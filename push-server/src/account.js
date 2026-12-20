// Email sign-in with a 6-digit code, and task sync (Cloudflare D1).
// Only the account's email and its tasks are stored; codes and session tokens are stored hashed.
const CODE_TTL = 10 * 60 * 1000;
const SESSION_TTL = 365 * 864e5;
const MAX_ATTEMPTS = 5;

const enc = new TextEncoder();
async function sha256(s) {
  const h = await crypto.subtle.digest('SHA-256', enc.encode(s));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function normEmail(e) { return typeof e === 'string' ? e.trim().toLowerCase() : ''; }
function validEmail(e) { return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e); }

// fixed-window rate limit; returns true when allowed
async function allow(env, key, limit, windowMs) {
  const now = Date.now();
  const row = await env.DB.prepare('SELECT window_start, count FROM rate WHERE key = ?').bind(key).first();
  if (!row || now - row.window_start > windowMs) {
    await env.DB.prepare('INSERT INTO rate (key, window_start, count) VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET window_start = excluded.window_start, count = 1').bind(key, now).run();
    return true;
  }
  if (row.count >= limit) return false;
  await env.DB.prepare('UPDATE rate SET count = count + 1 WHERE key = ?').bind(key).run();
  return true;
}

const MAIL = {
  fa: (code) => ({
    subject: 'کد ورود Task Management: ' + code,
    html: '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:15px;line-height:1.8">سلام 👋<br>کد ورود شما به <b>Task Management</b>:<div style="font-size:30px;font-weight:bold;letter-spacing:6px;margin:14px 0;direction:ltr;text-align:right">' + code + '</div>این کد ۱۰ دقیقه اعتبار داره. اگه شما درخواست ورود نداده‌اید، این ایمیل رو نادیده بگیرید.</div>',
    text: 'کد ورود Task Management: ' + code + '\nاین کد ۱۰ دقیقه اعتبار داره.'
  }),
  en: (code) => ({
    subject: 'Your Task Management sign-in code: ' + code,
    html: '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">Hi 👋<br>Your sign-in code for <b>Task Management</b>:<div style="font-size:30px;font-weight:bold;letter-spacing:6px;margin:14px 0">' + code + '</div>It is valid for 10 minutes. If you didn’t try to sign in, you can ignore this email.</div>',
    text: 'Your Task Management sign-in code: ' + code + '\nIt is valid for 10 minutes.'
  })
};
async function sendMail(env, to, lang, code) {
  const m = (MAIL[lang] || MAIL.en)(code);
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: env.MAIL_FROM_NAME || 'Task Management', email: env.MAIL_FROM },
      to: [{ email: to }], subject: m.subject, htmlContent: m.html, textContent: m.text
    })
  });
  if (!res.ok) throw new Error('mail ' + res.status + ' ' + (await res.text()).slice(0, 200));
}

export async function authStart(body, env, ip) {
  if (!env.BREVO_API_KEY || !env.MAIL_FROM) return [503, { error: 'email-not-configured' }];
  const email = normEmail(body.email);
  if (!validEmail(email)) return [400, { error: 'bad-email' }];
  if (!(await allow(env, 'ip:' + ip, 20, 3600e3))) return [429, { error: 'too-many' }];
  if (!(await allow(env, 'mail:' + email, 5, 3600e3))) return [429, { error: 'too-many' }];
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  const code = String(n).padStart(6, '0');
  await env.DB.prepare('INSERT INTO codes (email, code_hash, expires, attempts) VALUES (?, ?, ?, 0) ON CONFLICT(email) DO UPDATE SET code_hash = excluded.code_hash, expires = excluded.expires, attempts = 0')
    .bind(email, await sha256(email + ':' + code), Date.now() + CODE_TTL).run();
  await sendMail(env, email, body.lang === 'fa' ? 'fa' : 'en', code);
  return [200, { ok: true }];
}

export async function authVerify(body, env) {
  const email = normEmail(body.email), code = String(body.code || '').replace(/\D/g, '');
  if (!validEmail(email) || code.length !== 6) return [400, { error: 'bad-code' }];
  const row = await env.DB.prepare('SELECT code_hash, expires, attempts FROM codes WHERE email = ?').bind(email).first();
  if (!row || row.expires < Date.now()) return [400, { error: 'expired' }];
  if (row.attempts >= MAX_ATTEMPTS) return [429, { error: 'too-many' }];
  if (row.code_hash !== await sha256(email + ':' + code)) {
    await env.DB.prepare('UPDATE codes SET attempts = attempts + 1 WHERE email = ?').bind(email).run();
    return [400, { error: 'bad-code' }];
  }
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const token = [...raw].map(b => b.toString(16).padStart(2, '0')).join('');
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM codes WHERE email = ?').bind(email),
    env.DB.prepare('INSERT INTO sessions (token_hash, email, created, last_seen) VALUES (?, ?, ?, ?)').bind(await sha256(token), email, now, now)
  ]);
  return [200, { ok: true, token, email }];
}

export async function sessionEmail(req, env) {
  const m = /^Bearer ([0-9a-f]{64})$/.exec(req.headers.get('Authorization') || '');
  if (!m) return null;
  const h = await sha256(m[1]);
  const row = await env.DB.prepare('SELECT email, last_seen FROM sessions WHERE token_hash = ?').bind(h).first();
  if (!row || Date.now() - row.last_seen > SESSION_TTL) return null;
  if (Date.now() - row.last_seen > 864e5) await env.DB.prepare('UPDATE sessions SET last_seen = ? WHERE token_hash = ?').bind(Date.now(), h).run();
  return { email: row.email, tokenHash: h };
}

export async function logout(sess, env) {
  await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(sess.tokenHash).run();
  return [200, { ok: true }];
}

export async function deleteAccount(sess, env) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM tasks WHERE email = ?').bind(sess.email),
    env.DB.prepare('DELETE FROM sessions WHERE email = ?').bind(sess.email),
    env.DB.prepare('DELETE FROM codes WHERE email = ?').bind(sess.email)
  ]);
  return [200, { ok: true }];
}

// body: { cursor: number, changes: [{ id, updated, deleted, data }] }
// Per-task last-writer-wins on `updated`. Returns every row changed since `cursor`.
export async function sync(sess, body, env) {
  const now = Date.now();
  const changes = Array.isArray(body.changes) ? body.changes : [];
  if (changes.length > 2000) return [413, { error: 'too-many-changes' }];
  const stmts = [];
  for (const c of changes) {
    if (!c || typeof c.id !== 'string' || c.id.length > 64 || typeof c.updated !== 'number') continue;
    const data = c.deleted ? null : JSON.stringify(c.data || {});
    if (data && data.length > 20000) continue;
    stmts.push(env.DB.prepare(
      'INSERT INTO tasks (email, id, data, updated, deleted, synced) VALUES (?, ?, ?, ?, ?, ?) ' +
      'ON CONFLICT(email, id) DO UPDATE SET data = excluded.data, updated = excluded.updated, deleted = excluded.deleted, synced = excluded.synced ' +
      'WHERE excluded.updated > tasks.updated'
    ).bind(sess.email, c.id, data, Math.min(c.updated, now + 60000), c.deleted ? 1 : 0, now));
  }
  for (let i = 0; i < stmts.length; i += 100) await env.DB.batch(stmts.slice(i, i + 100));
  const cursor = Number(body.cursor) || 0;
  const byId = new Map();
  const rows = await env.DB.prepare('SELECT id, data, updated, deleted FROM tasks WHERE email = ? AND synced >= ?').bind(sess.email, cursor).all();
  rows.results.forEach(r => byId.set(r.id, r));
  // also return the stored version of every task the client sent (its write may have lost to a newer one)
  const ids = changes.map(c => c && c.id).filter(id => typeof id === 'string' && !byId.has(id));
  for (let i = 0; i < ids.length; i += 90) {
    const part = ids.slice(i, i + 90);
    const res = await env.DB.prepare('SELECT id, data, updated, deleted FROM tasks WHERE email = ? AND id IN (' + part.map(() => '?').join(',') + ')').bind(sess.email, ...part).all();
    res.results.forEach(r => byId.set(r.id, r));
  }
  return [200, {
    cursor: now,
    items: [...byId.values()].map(r => ({ id: r.id, updated: r.updated, deleted: !!r.deleted, data: r.data ? JSON.parse(r.data) : null }))
  }];
}
