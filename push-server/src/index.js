// Task Management push server (Cloudflare Worker).
// - POST /subscribe   {subscription, tz, times:{morning,noon,evening}, lang}
// - POST /unsubscribe {endpoint}
// - cron (every 15 min): sends a push to each phone whose local reminder time just arrived.
// The push only says which summary to show ("morning" / "noon" / "evening"); the phone builds
// the text from its own tasks, so no task data ever reaches this server.
import { sendPush } from './webpush.js';
import { authStart, authVerify, sessionEmail, logout, deleteAccount, sync } from './account.js';

const PUSH_HOSTS = [/\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /^android\.googleapis\.com$/];
const KINDS = ['morning', 'noon', 'evening'];
const DEFAULT_TIMES = { morning: '08:00', noon: '13:00', evening: '21:00' };
const WINDOW_MIN = 15; // matches the cron interval

function cors(env, req) {
  const origin = req.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  // also the Android/iOS app shells (https://localhost, capacitor://localhost)
  const ok = allowed.includes(origin) || /^(https?|capacitor):\/\/localhost(:\d+)?$/.test(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : (allowed[0] || '*'),
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin'
  };
}
function json(data, status, headers) {
  return new Response(JSON.stringify(data), { status: status || 200, headers: { 'Content-Type': 'application/json', ...headers } });
}
async function keyFor(endpoint) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return 'sub:' + [...new Uint8Array(h)].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
}
function validTime(s) { return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s); }
function validTz(tz) {
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch (e) { return false; }
}
function validSub(sub) {
  if (!sub || typeof sub.endpoint !== 'string' || !sub.keys || typeof sub.keys.p256dh !== 'string' || typeof sub.keys.auth !== 'string') return false;
  let u; try { u = new URL(sub.endpoint); } catch (e) { return false; }
  return u.protocol === 'https:' && PUSH_HOSTS.some(re => re.test(u.hostname)) && sub.endpoint.length < 1024 &&
    sub.keys.p256dh.length < 200 && sub.keys.auth.length < 100;
}

async function handle(req, env) {
  const h = cors(env, req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  const url = new URL(req.url);
  if (req.method === 'GET' && url.pathname === '/') return json({ ok: true, service: 'task-management-push', accounts: !!(env.DB && env.BREVO_API_KEY && env.MAIL_FROM) }, 200, h);
  if (req.method !== 'POST') return json({ error: 'not found' }, 404, h);
  const raw = await req.text();
  const big = url.pathname === '/sync';
  if (raw.length > (big ? 2e6 : 4096)) return json({ error: 'too large' }, 413, h);
  let body; try { body = JSON.parse(raw); } catch (e) { return json({ error: 'bad json' }, 400, h); }

  // ---- accounts & sync (optional) ----
  if (url.pathname.startsWith('/auth/') || url.pathname === '/sync' || url.pathname === '/account/delete') {
    if (!env.DB) return json({ error: 'accounts-not-configured' }, 503, h);
    let out;
    if (url.pathname === '/auth/start') out = await authStart(body, env, req.headers.get('CF-Connecting-IP') || 'unknown');
    else if (url.pathname === '/auth/verify') out = await authVerify(body, env);
    else {
      const sess = await sessionEmail(req, env);
      if (!sess) return json({ error: 'signed-out' }, 401, h);
      if (url.pathname === '/auth/logout') out = await logout(sess, env);
      else if (url.pathname === '/account/delete') out = await deleteAccount(sess, env);
      else if (url.pathname === '/sync') out = await sync(sess, body, env);
      else out = [404, { error: 'not found' }];
    }
    return json(out[1], out[0], h);
  }

  if (url.pathname === '/subscribe') {
    const sub = body.subscription;
    if (!validSub(sub)) return json({ error: 'bad subscription' }, 400, h);
    const tz = validTz(body.tz) ? body.tz : 'UTC';
    const times = {};
    for (const k of KINDS) times[k] = body.times && (body.times[k] === '' || body.times[k] === null) ? null : validTime(body.times && body.times[k]) ? body.times[k] : DEFAULT_TIMES[k];
    const rec = { sub: { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }, tz, times, lang: body.lang === 'en' ? 'en' : 'fa', updated: Date.now() };
    await env.SUBS.put(await keyFor(sub.endpoint), JSON.stringify(rec));
    return json({ ok: true }, 200, h);
  }
  if (url.pathname === '/unsubscribe') {
    if (typeof body.endpoint !== 'string') return json({ error: 'bad endpoint' }, 400, h);
    await env.SUBS.delete(await keyFor(body.endpoint));
    return json({ ok: true }, 200, h);
  }
  if (url.pathname === '/test') {
    // send one push right now to the given (already registered) subscription
    if (typeof body.endpoint !== 'string') return json({ error: 'bad endpoint' }, 400, h);
    const stored = await env.SUBS.get(await keyFor(body.endpoint));
    if (!stored) return json({ error: 'not registered' }, 404, h);
    const rec = JSON.parse(stored);
    const res = await sendPush(rec.sub, JSON.stringify({ kind: KINDS.includes(body.kind) ? body.kind : 'morning', test: true }), env);
    return json({ ok: res.ok, status: res.status }, res.ok ? 200 : 502, h);
  }
  return json({ error: 'not found' }, 404, h);
}

// minutes since local midnight for `date` in time zone `tz`
function localMinutes(date, tz) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const get = t => +p.find(x => x.type === t).value;
  return get('hour') * 60 + get('minute');
}
// which summary (if any) is due in the window (now - WINDOW_MIN, now]
export function dueKind(rec, now) {
  const m = localMinutes(now, rec.tz);
  for (const k of KINDS) {
    const t = rec.times && rec.times[k];
    if (!t) continue;
    const [hh, mm] = t.split(':').map(Number), at = hh * 60 + mm;
    const diff = (m - at + 1440) % 1440;
    if (diff < WINDOW_MIN) return k;
  }
  return null;
}

async function tick(env, now) {
  let cursor, sent = 0, removed = 0, failed = 0;
  do {
    const page = await env.SUBS.list({ prefix: 'sub:', cursor });
    cursor = page.list_complete ? null : page.cursor;
    for (const { name } of page.keys) {
      const raw = await env.SUBS.get(name);
      if (!raw) continue;
      const rec = JSON.parse(raw);
      const kind = dueKind(rec, now);
      if (!kind) continue;
      try {
        const res = await sendPush(rec.sub, JSON.stringify({ kind }), env);
        if (res.status === 404 || res.status === 410) { await env.SUBS.delete(name); removed++; }
        else if (res.ok) sent++;
        else { failed++; console.log('push failed', res.status, await res.text()); }
      } catch (e) { failed++; console.log('push error', e && e.message); }
    }
  } while (cursor);
  console.log(JSON.stringify({ sent, removed, failed }));
}

export default {
  fetch: (req, env) => handle(req, env).catch(e => json({ error: String(e && e.message || e) }, 500, cors(env, req))),
  scheduled: (event, env, ctx) => { ctx.waitUntil(tick(env, new Date(event.scheduledTime))); }
};
