/* Service worker: offline support + daily notifications */
importScripts('js/config.js', 'js/i18n.js', 'js/jalali.js', 'js/core.js');

var VERSION = 'v1.6.0';
var CACHE = 'olaviat-' + VERSION;
var ASSETS = [
  './', 'index.html', 'css/style.css', 'js/config.js', 'js/i18n.js', 'js/jalali.js', 'js/core.js', 'js/parser.js', 'js/native.js', 'js/voice.js', 'js/account.js', 'js/app.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/badge-96.png',
  'fonts/Vazirmatn-UI-Regular.woff2', 'fonts/Vazirmatn-UI-Medium.woff2', 'fonts/Vazirmatn-UI-Bold.woff2'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// network-first for the page (so updates arrive quickly), cache-first for the rest
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put('index.html', copy); });
      return res;
    }).catch(function () { return caches.match('index.html'); }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    });
  }));
});

function kindNow() {
  var h = new Date().getHours();
  return h < 11 ? 'morning' : h < 18 ? 'noon' : 'evening';
}

function showSummary(kind) {
  return Core.loadState().then(function (state) {
    var m = Core.summary(state, kind);
    state.meta.lastNotified = state.meta.lastNotified || {};
    state.meta.lastNotified[kind] = Core.today();
    return Core.saveState(state).then(function () {
      return self.registration.showNotification(m.title, {
        body: m.body,
        tag: 'olaviat-' + m.tag,
        renotify: true,
        dir: self.I18N.dir(),
        lang: state.settings.lang,
        icon: 'icons/icon-192.png',
        badge: 'icons/badge-96.png',
        data: { url: kind === 'morning' ? './?plan=1' : './' }
      });
    });
  });
}

// push from GitHub Actions; the text is built on the phone from the local tasks
self.addEventListener('push', function (e) {
  var kind = kindNow();
  try {
    var data = e.data ? e.data.json() : null;
    if (data && data.kind) kind = data.kind;
  } catch (err) { /* no payload */ }
  e.waitUntil(showSummary(kind));
});

// fallback: periodic background sync (Chrome on Android, installed app only)
self.addEventListener('periodicsync', function (e) {
  if (e.tag !== 'daily-summary') return;
  e.waitUntil(Core.loadState().then(function (state) {
    var last = (state.meta.lastNotified || {}).morning;
    if (last === Core.today() || new Date().getHours() < 7) return;
    return showSummary('morning');
  }));
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      if ('focus' in list[i]) return list[i].focus();
    }
    return self.clients.openWindow(url);
  }));
});
