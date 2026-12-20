/* Native layer for the Android app (Capacitor). On the web every function is a harmless no-op.
   - local notifications: daily summaries + exact-time task reminders, scheduled on the phone (no server)
   - speech recognition through Android's own recognizer
   - saving/sharing files (backups) */
(function (root) {
  'use strict';
  var Cap = root.Capacitor;
  var isNative = !!(Cap && typeof Cap.isNativePlatform === 'function' && Cap.isNativePlatform());

  function plugin(name) {
    if (!isNative) return null;
    if (Cap.isPluginAvailable && !Cap.isPluginAvailable(name) && !(Cap.PluginHeaders || []).some(function (h) { return h.name === name; })) return null;
    try { return Cap.registerPlugin ? Cap.registerPlugin(name) : (Cap.Plugins && Cap.Plugins[name]) || null; } catch (e) { return null; }
  }
  var LN = plugin('LocalNotifications');
  var SPEECH = plugin('SpeechRecognition');
  var FS = plugin('Filesystem');
  var SHARE = plugin('Share');

  /* ---------- notifications ---------- */
  var KINDS = ['morning', 'noon', 'evening'];
  var DAYS_AHEAD = 7;

  function hashId(str) {
    var h = 0;
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
    return 100000 + Math.abs(h) % 800000;
  }
  function at(iso, hm) {
    var p = iso.split('-'), t = (hm || '08:00').split(':');
    return new Date(+p[0], +p[1] - 1, +p[2], +t[0], +t[1], 0, 0);
  }

  function permission() {
    if (!LN) return Promise.resolve({ display: 'unsupported', exact: 'unsupported' });
    return LN.checkPermissions().then(function (p) {
      var exactP = LN.checkExactNotificationSetting ? LN.checkExactNotificationSetting().catch(function () { return { exact_alarm: 'granted' }; }) : Promise.resolve({ exact_alarm: 'granted' });
      return exactP.then(function (e) { return { display: p.display, exact: e.exact_alarm }; });
    });
  }
  function requestPermission() {
    if (!LN) return Promise.resolve({ display: 'unsupported' });
    return LN.requestPermissions();
  }
  function openExactAlarmSettings() {
    return LN && LN.changeExactNotificationSetting ? LN.changeExactNotificationSetting() : Promise.resolve();
  }

  var timer = null;
  // Rebuilds every scheduled notification from the current tasks. Called (debounced) after each change.
  function reschedule(state) {
    if (!LN) return;
    clearTimeout(timer);
    timer = setTimeout(function () { doReschedule(state).catch(function (e) { console.warn('reschedule', e); }); }, 1200);
  }
  function doReschedule(state) {
    var C = root.Core, s = state.settings, now = new Date();
    return LN.checkPermissions().then(function (p) {
      if (p.display !== 'granted') return;
      return LN.getPending().then(function (pending) {
        var ids = (pending.notifications || []).map(function (n) { return { id: n.id }; });
        return ids.length ? LN.cancel({ notifications: ids }) : null;
      }).then(function () {
        var list = [], today = C.today();
        if (s.notifyDaily !== false) {
          for (var d = 0; d < DAYS_AHEAD; d++) {
            var day = C.addDays(today, d);
            KINDS.forEach(function (kind, k) {
              var when = at(day, s['notify_' + kind]);
              if (when <= now) return;
              var m = C.summary(state, kind, day);
              list.push({ id: 1000 + d * 10 + k, title: m.title, body: m.body, largeBody: m.body, schedule: { at: when, allowWhileIdle: true }, extra: { kind: kind } });
            });
          }
        }
        if (s.notifyTasks !== false) {
          var horizon = C.addDays(today, 30);
          state.tasks.forEach(function (x) {
            if (x.done || !x.due || !x.time || x.due > horizon) return;
            var when = at(x.due, x.time);
            if (when <= now) return;
            list.push({ id: hashId(x.id), title: '⏰ ' + x.title, body: root.I18N.t('q' + C.quadrant(x, s) + 'Name') + (x.notes ? ' · ' + x.notes : ''),
              schedule: { at: when, allowWhileIdle: true }, extra: { taskId: x.id } });
          });
        }
        restoreLocale(state);
        return list.length ? LN.schedule({ notifications: list }) : null;
      });
    });
  }
  // summary() switches locale while building texts; keep the app's locale afterwards
  function restoreLocale(state) { root.Core.setLocale(state.settings); }

  function testNotification(title, body) {
    if (!LN) return Promise.resolve();
    return LN.schedule({ notifications: [{ id: 99, title: title, body: body, largeBody: body, schedule: { at: new Date(Date.now() + 2000), allowWhileIdle: true } }] });
  }

  /* ---------- speech ---------- */
  function speechAvailable() {
    if (!SPEECH) return Promise.resolve(false);
    return SPEECH.available().then(function (r) { return !!r.available; }).catch(function () { return false; });
  }
  function listen(lang, prompt) {
    return SPEECH.checkPermissions().then(function (p) {
      return p.speechRecognition === 'granted' ? p : SPEECH.requestPermissions();
    }).then(function (p) {
      if (p.speechRecognition !== 'granted') { var e = new Error('not-allowed'); e.code = 'not-allowed'; throw e; }
      return SPEECH.start({ language: lang, maxResults: 1, prompt: prompt, partialResults: false, popup: true });
    }).then(function (r) { return (r && r.matches && r.matches[0]) || ''; });
  }
  function stopListening() { return SPEECH ? SPEECH.stop().catch(function () {}) : Promise.resolve(); }

  /* ---------- files ---------- */
  function shareFile(name, text) {
    return FS.writeFile({ path: name, data: text, directory: 'CACHE', encoding: 'utf8' }).then(function (r) {
      return SHARE.share({ title: name, files: [r.uri] });
    });
  }

  root.Native = {
    isNative: isNative,
    hasNotifications: !!LN,
    hasSpeech: !!SPEECH,
    hasFiles: !!(FS && SHARE),
    permission: permission,
    requestPermission: requestPermission,
    openExactAlarmSettings: openExactAlarmSettings,
    reschedule: reschedule,
    testNotification: testNotification,
    speechAvailable: speechAvailable,
    listen: listen,
    stopListening: stopListening,
    shareFile: shareFile
  };
})(typeof self !== 'undefined' ? self : this);
