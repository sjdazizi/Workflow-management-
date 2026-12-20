/* Optional account: sign in with an emailed 6-digit code, then tasks are backed up
 * and kept in sync across devices through the reminder server (Cloudflare).
 * Without signing in nothing changes: tasks stay only on this phone.
 * The session token and sync bookkeeping live in localStorage (never in backups). */
(function () {
  'use strict';
  var LS = 'tm.account';
  var CFG = self.APP_CONFIG || {};

  function load() { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { return null; } }
  function store(a) { try { if (a) localStorage.setItem(LS, JSON.stringify(a)); else localStorage.removeItem(LS); } catch (e) { /* private mode */ } }
  var acc = load();

  function server() { return (CFG.pushServer || '').replace(/\/$/, ''); }
  // the account section only appears once the server says email sign-in is set up
  var LS_F = 'tm.account.ready';
  var ready = (function () { try { return localStorage.getItem(LS_F) === '1'; } catch (e) { return false; } })();
  function available() { return !!server() && (ready || !!acc); }
  function checkServer() {
    if (!server()) return Promise.resolve(false);
    return fetch(server() + '/').then(function (r) { return r.json(); }).then(function (j) {
      var was = ready; ready = !!j.accounts;
      try { localStorage.setItem(LS_F, ready ? '1' : '0'); } catch (e) { /* ignore */ }
      return ready !== was;
    }).catch(function () { return false; });
  }
  function hash(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36) + ':' + str.length.toString(36);
  }

  function call(path, body, auth) {
    var headers = { 'Content-Type': 'application/json' };
    if (auth && acc) headers.Authorization = 'Bearer ' + acc.token;
    return fetch(server() + path, { method: 'POST', headers: headers, body: JSON.stringify(body || {}) })
      .catch(function (e) { var err = new Error('network'); err.code = 'network'; err.detail = e && e.message; throw err; })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (j) {
          if (res.ok) return j;
          var err = new Error(j.error || ('HTTP ' + res.status)); err.code = j.error || 'http'; err.status = res.status;
          if (res.status === 401 && auth) { acc = null; store(null); }
          throw err;
        });
      });
  }

  function start(email, lang) { return call('/auth/start', { email: email, lang: lang }); }
  function verify(email, code) {
    return call('/auth/verify', { email: email, code: code }).then(function (j) {
      acc = { email: j.email, token: j.token, cursor: 0, snap: {}, lastSync: 0 };
      store(acc);
      return j;
    });
  }
  function logout() {
    var p = acc ? call('/auth/logout', {}, true).catch(function () {}) : Promise.resolve();
    return p.then(function () { acc = null; store(null); });
  }
  function deleteAccount() {
    return call('/account/delete', {}, true).then(function () { acc = null; store(null); });
  }

  /* Two-way sync of state.tasks. Local edits are detected by comparing each task with the
   * version last agreed with the server (snap: id -> [hash, updated]); per task the newest edit wins. */
  var running = null;
  function sync(state) {
    if (!acc || !available()) return Promise.resolve({ changed: false });
    if (running) return running;
    var now = Date.now(), snap = acc.snap || {}, sent = {}, changes = [], seen = {};
    state.tasks.forEach(function (t) {
      seen[t.id] = true;
      var h = hash(JSON.stringify(t)), s = snap[t.id];
      if (!s || s[0] !== h) {
        var u = Math.max(now, s ? s[1] + 1 : 0);
        changes.push({ id: t.id, updated: u, data: t });
        sent[t.id] = [h, u];
      }
    });
    Object.keys(snap).forEach(function (id) {
      if (!seen[id]) { var u = Math.max(now, snap[id][1] + 1); changes.push({ id: id, updated: u, deleted: true }); sent[id] = [null, u]; }
    });
    var mine = acc;
    running = call('/sync', { cursor: acc.cursor || 0, changes: changes }, true).then(function (res) {
      if (acc !== mine) return { changed: false }; // signed out meanwhile
      var changed = false;
      var index = {};
      state.tasks.forEach(function (t, i) { index[t.id] = i; });
      (res.items || []).forEach(function (it) {
        var mineSent = sent[it.id];
        if (mineSent && mineSent[1] === it.updated) { // our own write, acknowledged
          if (it.deleted) delete snap[it.id]; else snap[it.id] = mineSent;
          return;
        }
        var i = index[it.id], local = i == null ? null : state.tasks[i];
        var base = snap[it.id];
        var localDirty = local ? (!base || hash(JSON.stringify(local)) !== base[0]) : !!base;
        if (localDirty && mineSent && mineSent[1] > it.updated) return; // ours is newer; already sent
        if (it.deleted) {
          if (local) { state.tasks.splice(i, 1); index = {}; state.tasks.forEach(function (t, k) { index[t.id] = k; }); changed = true; }
          delete snap[it.id];
        } else if (it.data) {
          if (local) state.tasks[i] = it.data; else { state.tasks.push(it.data); index[it.id] = state.tasks.length - 1; }
          snap[it.id] = [hash(JSON.stringify(it.data)), it.updated];
          changed = true;
        }
      });
      acc.snap = snap; acc.cursor = res.cursor; acc.lastSync = Date.now();
      store(acc);
      return { changed: changed, sent: changes.length };
    });
    var done = function () { running = null; };
    running.then(done, done);
    return running;
  }

  self.Account = {
    available: available, checkServer: checkServer,
    signedIn: function () { return !!acc; },
    email: function () { return acc ? acc.email : ''; },
    lastSync: function () { return acc ? acc.lastSync : 0; },
    start: start, verify: verify, logout: logout, deleteAccount: deleteAccount, sync: sync
  };
})();
