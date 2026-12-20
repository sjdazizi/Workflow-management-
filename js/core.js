/* Shared logic for the app and the service worker: dates (Jalali/Gregorian), quadrants, storage, notification text */
(function (root) {
  'use strict';
  var J = root.Jalali, L = root.I18N, t = L.t, num = L.num;

  /* ---------- locale (language, calendar, week start) ---------- */
  var loc = { calendar: 'jalali', weekStart: 6 }; // weekStart: getUTCDay of first day (6 = Sat, 0 = Sun, 1 = Mon)
  function setLocale(s) {
    L.setLang(s.lang);
    loc.calendar = s.calendar === 'gregorian' ? 'gregorian' : 'jalali';
    loc.weekStart = +s.weekStart;
  }

  /* ---------- basic ISO date helpers ('YYYY-MM-DD', local) ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today() { return isoOf(new Date()); }
  function parse(iso) { var p = iso.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function addDays(iso, n) {
    var d = new Date(parse(iso) + n * 86400000);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  function diffDays(a, b) { return Math.round((parse(b) - parse(a)) / 86400000); } // b - a
  function weekday(iso) { return new Date(parse(iso)).getUTCDay(); }
  function weekIndex(iso) { return (weekday(iso) - loc.weekStart + 7) % 7; }
  function weekStart(iso) { return addDays(iso, -weekIndex(iso)); }
  function weekEnd(iso) { return addDays(weekStart(iso), 6); }
  // column headers for week/month grids, in week order
  function weekHeaders() {
    var s = L.weekdaysShort(), out = [];
    for (var i = 0; i < 7; i++) out.push(s[(loc.weekStart + i) % 7]);
    return out;
  }

  /* ---------- calendar-aware parts ---------- */
  function gLen(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  var CAL = {
    jalali: {
      parts: function (iso) { var j = J.toJalali(iso); return { y: j.jy, m: j.jm, d: j.jd }; },
      iso: function (y, m, d) { return J.toISO(y, m, d); },
      len: function (y, m) { return J.monthLength(y, m); }
    },
    gregorian: {
      parts: function (iso) { var p = iso.split('-'); return { y: +p[0], m: +p[1], d: +p[2] }; },
      iso: function (y, m, d) { return y + '-' + pad(m) + '-' + pad(d); },
      len: gLen
    }
  };
  function cal() { return CAL[loc.calendar]; }
  function parts(iso) { return cal().parts(iso); }
  function fromParts(y, m, d) { return cal().iso(y, m, d); }
  function monthLength(y, m) { return cal().len(y, m); }
  function monthStart(iso) { var p = parts(iso); return fromParts(p.y, p.m, 1); }
  function monthEnd(iso) { var p = parts(iso); return fromParts(p.y, p.m, monthLength(p.y, p.m)); }
  function addMonths(iso, n) {
    var p = parts(iso);
    var m = p.m - 1 + n;
    var y = p.y + Math.floor(m / 12);
    m = ((m % 12) + 12) % 12 + 1;
    return fromParts(y, m, Math.min(p.d, monthLength(y, m)));
  }
  function monthName(m) { return L.months(loc.calendar)[m - 1]; }
  function monthTitle(iso) { var p = parts(iso); return monthName(p.m) + ' ' + num(p.y); }
  function shortDate(iso) {
    var p = parts(iso);
    return L.getLang() === 'en' && loc.calendar === 'gregorian' ? monthName(p.m).slice(0, 3) + ' ' + p.d : num(p.d) + ' ' + monthName(p.m);
  }
  function fullDate(iso) {
    var p = parts(iso), wd = L.weekdays()[weekday(iso)];
    if (L.getLang() === 'en') return wd + ', ' + (loc.calendar === 'gregorian' ? monthName(p.m) + ' ' + p.d : p.d + ' ' + monthName(p.m)) + ', ' + p.y;
    return wd + ' ' + num(p.d) + ' ' + monthName(p.m) + ' ' + num(p.y);
  }
  function relDate(iso, ref) {
    ref = ref || today();
    var d = diffDays(ref, iso);
    if (d === 0) return t('today');
    if (d === 1) return t('tomorrow');
    if (d === 2) return t('dayAfter');
    if (d === -1) return t('yesterday');
    if (d < -1) return t('daysAgo', { n: -d });
    if (d < 7) return L.weekdays()[weekday(iso)];
    return shortDate(iso);
  }

  /* ---------- Eisenhower matrix ---------- */
  function quad(k) { return { key: k, name: t('q' + k + 'Name'), verb: t('q' + k + 'Verb'), hint: t('q' + k + 'Hint') }; }

  function defaultState() {
    var lang = L.detect();
    return {
      version: 2,
      tasks: [],
      settings: {
        lang: lang,
        calendar: lang === 'fa' ? 'jalali' : 'gregorian',
        weekStart: lang === 'fa' ? 6 : 1,
        name: '',
        autoUrgentDays: 2,
        dailyLimit: 5,
        theme: 'auto',
        // Android app: on-device reminders
        notifyDaily: true, notifyTasks: true,
        notify_morning: '08:00', notify_noon: '13:00', notify_evening: '21:00'
      },
      meta: { lastPlanDate: null, lastNotified: {}, installedAt: Date.now() }
    };
  }

  function isClassified(x) { return x.important !== null && x.important !== undefined; }
  // recurring tasks (habits) and tasks explicitly set as non-urgent never become urgent automatically
  function autoUrgent(x, s, ref) {
    if (!x.due || x.noAuto || (x.repeat && x.repeat !== 'none')) return false;
    return diffDays(ref || today(), x.due) <= (s ? s.autoUrgentDays : 2);
  }
  function isUrgent(x, s, ref) { return !!x.urgent || autoUrgent(x, s, ref); }
  function quadrant(x, s, ref) {
    if (!isClassified(x)) return 0;
    var u = isUrgent(x, s, ref);
    if (x.important) return u ? 1 : 2;
    return u ? 3 : 4;
  }
  function isOverdue(x, ref) { return !x.done && !!x.due && x.due < (ref || today()); }
  function isForToday(x, ref) {
    ref = ref || today();
    if (x.done) return false;
    return (x.due && x.due <= ref) || x.planned === ref;
  }
  function sortTasks(list, s, ref) {
    return list.slice().sort(function (a, b) {
      var qa = quadrant(a, s, ref) || 9, qb = quadrant(b, s, ref) || 9;
      if (qa !== qb) return qa - qb;
      var da = a.due || '9999', db = b.due || '9999';
      if (da !== db) return da < db ? -1 : 1;
      var ta = a.time || '99', tb = b.time || '99';
      if (ta !== tb) return ta < tb ? -1 : 1;
      return (a.createdAt || 0) - (b.createdAt || 0);
    });
  }
  function nextDue(x, ref) {
    ref = ref || today();
    function step(d) {
      if (x.repeat === 'daily') return addDays(d, 1);
      if (x.repeat === 'weekly') return addDays(d, 7);
      if (x.repeat === 'monthly') return addMonths(d, 1);
      return null;
    }
    var n = step(x.due || ref), guard = 0;
    while (n && n <= ref && guard++ < 1000) n = step(n);
    return n;
  }

  /* ---------- storage (IndexedDB, readable from the service worker) ---------- */
  var DB_NAME = 'eisenhower', STORE = 'kv';
  function openDB() {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () { req.result.createObjectStore(STORE); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }
  function idbGet(key) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var r = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
        r.onsuccess = function () { resolve(r.result); };
        r.onerror = function () { reject(r.error); };
      });
    });
  }
  function idbSet(key, val) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(val, key);
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }
  function loadState() {
    return idbGet('state').then(function (s) {
      var d = defaultState();
      if (s) {
        s.settings = Object.assign(d.settings, s.settings || {});
        s.meta = Object.assign(d.meta, s.meta || {});
        s.tasks = s.tasks || [];
      } else s = d;
      setLocale(s.settings);
      return s;
    });
  }
  function saveState(s) { return idbSet('state', s); }

  /* ---------- notification text ---------- */
  function summary(state, kind, refDay) {
    setLocale(state.settings);
    var ref = refDay || today(), s = state.settings;
    var open = state.tasks.filter(function (x) { return !x.done; });
    var todays = sortTasks(open.filter(function (x) { return isForToday(x, ref); }), s, ref);
    var overdue = todays.filter(function (x) { return isOverdue(x, ref); });
    var q1 = todays.filter(function (x) { return quadrant(x, s, ref) === 1; });
    var inbox = open.filter(function (x) { return !isClassified(x); });
    var doneToday = state.tasks.filter(function (x) { return x.done && x.doneAt && isoOf(new Date(x.doneAt)) === ref; });
    var q2 = sortTasks(open.filter(function (x) { return quadrant(x, s, ref) === 2 && !isForToday(x, ref); }), s, ref);
    var name = s.name ? (L.getLang() === 'en' ? ', ' : ' ') + s.name : '';
    var lines = [];

    if (kind === 'evening') {
      lines.push(doneToday.length ? t('nEveDone', { n: doneToday.length }) : t('nEveNone'));
      lines.push(todays.length ? t('nEveLeft', { n: todays.length }) : t('nEvePlan'));
      return { title: t('nEveTitle', { name: name }), body: lines.join('\n'), tag: 'evening' };
    }
    if (kind === 'noon') {
      if (q1.length) { lines.push(t('nNoonQ1', { n: q1.length })); lines.push(t('nFirst', { x: q1[0].title })); }
      else if (todays.length) { lines.push(t('nNoonLeft', { n: todays.length })); lines.push(t('nNext', { x: todays[0].title })); }
      else { lines.push(t('nNoonClear')); if (q2.length) lines.push(t('nNoonQ2', { x: q2[0].title })); }
      return { title: t('nNoonTitle'), body: lines.join('\n'), tag: 'noon' };
    }
    if (todays.length) {
      var p = [t('nMornCount', { n: todays.length })];
      if (q1.length) p.push(t('nMornQ1', { n: q1.length }));
      lines.push(p.join(' · '));
      lines.push(overdue.length ? t('nMornLate', { n: overdue.length, x: overdue[0].title }) : t('nFirst', { x: todays[0].title }));
    } else {
      lines.push(t('nMornNone'));
      if (q2.length) lines.push(t('nSuggest', { x: q2[0].title }));
    }
    if (inbox.length) lines.push(t('nInbox', { n: inbox.length }));
    return { title: t('nMornTitle', { name: name }), body: lines.join('\n'), tag: 'morning' };
  }

  root.Core = {
    setLocale: setLocale, locale: loc,
    isoOf: isoOf, today: today, addDays: addDays, diffDays: diffDays, weekday: weekday,
    weekIndex: weekIndex, weekStart: weekStart, weekEnd: weekEnd, weekHeaders: weekHeaders,
    parts: parts, fromParts: fromParts, monthLength: monthLength,
    monthStart: monthStart, monthEnd: monthEnd, addMonths: addMonths, monthTitle: monthTitle,
    fullDate: fullDate, shortDate: shortDate, relDate: relDate,
    quad: quad, defaultState: defaultState, isClassified: isClassified,
    autoUrgent: autoUrgent, isUrgent: isUrgent, quadrant: quadrant, isOverdue: isOverdue,
    isForToday: isForToday, sortTasks: sortTasks, nextDue: nextDue,
    loadState: loadState, saveState: saveState, summary: summary
  };
})(typeof self !== 'undefined' ? self : this);
