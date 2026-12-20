/* Task Management — task management with the Eisenhower matrix */
(function () {
  'use strict';
  var C = self.Core, L = self.I18N, CFG = self.APP_CONFIG || {}, N = self.Native, ACC = self.Account;
  var t = L.t, num = L.num;

  var state = null;
  var ui = {
    view: 'today', matrixFilter: 'all', expand: {}, showDone: false,
    planMode: 'week', planRef: C.today(), planSel: C.today()
  };
  var REPEAT_KEYS = ['none', 'daily', 'weekly', 'monthly'];
  function repLabel(k) { return t('rep' + k.charAt(0).toUpperCase() + k.slice(1)); }

  /* ---------- utils ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function S() { return state.settings; }
  function find(id) { return state.tasks.find(function (x) { return x.id === id; }); }
  function qOf(x) { return C.quadrant(x, S()); }
  function openTasks() { return state.tasks.filter(function (x) { return !x.done; }); }
  function hour() { return new Date().getHours(); }
  function isRTL() { return L.dir() === 'rtl'; }

  function save() { N.reschedule(state); schedulePushSync(); scheduleSync(); return C.saveState(state).catch(function (e) { console.error(e); toast(t('saveFail', { x: e.message })); }); }
  function commit() { save(); render(); if (sheet.open && sheet.render) sheet.refresh(); }

  var undoSnap = null;
  function snapshot() { undoSnap = JSON.stringify(state.tasks); }

  var toastTimer;
  function toast(msg, withUndo) {
    var el = $('#toast');
    el.innerHTML = '<span>' + esc(msg) + '</span>' + (withUndo ? '<button data-act="undo">' + t('undo') + '</button>' : '');
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, withUndo ? 5000 : 2600);
  }

  var ICON_CHECK = '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_MORE = '<svg viewBox="0 0 24 24" width="20" height="20"><circle cx="5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="19" cy="12" r="1.8" fill="currentColor"/></svg>';
  var CHEV_LEFT = '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CHEV_RIGHT = '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // "previous" points toward the start side: right in RTL, left in LTR
  function iconPrev() { return isRTL() ? CHEV_RIGHT : CHEV_LEFT; }
  function iconNext() { return isRTL() ? CHEV_LEFT : CHEV_RIGHT; }

  /* ---------- task operations ---------- */
  function newTask(p) {
    return Object.assign({
      id: uid(), title: '', notes: '', important: null, urgent: false, noAuto: false,
      due: null, time: null, repeat: 'none', planned: null, delegate: '',
      subtasks: [], done: false, doneAt: null, doneQ: null, postponed: 0, createdAt: Date.now()
    }, p || {});
  }
  function complete(x) {
    x.done = true;
    x.doneAt = Date.now();
    x.doneQ = qOf(x);
    if (x.repeat && x.repeat !== 'none') {
      var n = newTask({
        title: x.title, notes: x.notes, important: x.important, urgent: x.urgent, noAuto: x.noAuto,
        time: x.time, repeat: x.repeat, delegate: x.delegate,
        due: C.nextDue(x), subtasks: (x.subtasks || []).map(function (s) { return { id: uid(), title: s.title, done: false }; })
      });
      x.spawned = n.id;
      state.tasks.push(n);
    }
  }
  function uncomplete(x) {
    x.done = false; x.doneAt = null; x.doneQ = null;
    if (x.spawned) {
      var n = find(x.spawned);
      if (n && !n.done) state.tasks = state.tasks.filter(function (y) { return y !== n; });
      x.spawned = null;
    }
  }
  function setQuadrant(x, q) {
    q = +q;
    if (q === 0) { x.important = null; x.urgent = false; return; }
    x.important = q === 1 || q === 2;
    x.urgent = q === 1 || q === 3;
    // explicitly chosen "not urgent" while the deadline is close: switch off auto-urgency
    x.noAuto = false;
    if (!x.urgent && C.autoUrgent(x, S())) x.noAuto = true;
  }
  function postpone(x) {
    var td = C.today(), tm = C.addDays(td, 1);
    if (x.due && x.due <= td) x.due = tm;
    if (x.planned && x.planned <= td) x.planned = (x.due && x.due <= tm) ? null : tm;
    if (!x.due && !x.planned) x.planned = tm;
    x.postponed = (x.postponed || 0) + 1;
  }
  function planToday(x) { x.planned = C.today(); }
  function removeTask(x) { state.tasks = state.tasks.filter(function (y) { return y !== x; }); }

  /* ---------- task row ---------- */
  function metaHTML(x, opts) {
    opts = opts || {};
    var m = [], ref = C.today(), q = qOf(x);
    if (opts.showQuad) m.push('<span class="chip-tag qt' + q + '">' + t('q' + q + 'Name') + '</span>');
    if (x.due) {
      var d = C.diffDays(ref, x.due);
      if (!x.done && d < 0) m.push('<span class="late">' + (d === -1 ? t('lateYesterday') : t('lateDays', { n: -d })) + '</span>');
      else if (!opts.hideDate) m.push('<span>' + C.relDate(x.due) + '</span>');
    } else if (x.planned === ref && !x.done && !opts.hideDate) {
      m.push('<span>' + t('forToday') + '</span>');
    }
    if (x.time) m.push('<span>' + t('atTime', { t: num(x.time) }) + '</span>');
    if (x.repeat && x.repeat !== 'none') m.push('<span>↻ ' + repLabel(x.repeat) + '</span>');
    if (x.subtasks && x.subtasks.length) {
      var dn = x.subtasks.filter(function (s) { return s.done; }).length;
      m.push('<span>☑ ' + num(dn) + '/' + num(x.subtasks.length) + '</span>');
    }
    if (x.delegate) m.push('<span>' + t('delegatedTo', { x: esc(x.delegate) }) + '</span>');
    if (!x.done && !x.urgent && x.important !== null && C.autoUrgent(x, S())) m.push('<span class="warn">' + t('deadlineNear') + '</span>');
    if (!x.done && (x.postponed || 0) >= 3) m.push('<span class="warn">' + t('postponedN', { n: x.postponed }) + '</span>');
    return m.length ? '<div class="tmeta">' + m.join('') + '</div>' : '';
  }
  function taskRow(x, opts) {
    opts = opts || {};
    var q = qOf(x);
    var side = opts.suggest
      ? '<button class="add-today" data-act="today" data-id="' + x.id + '">' + t('addToday') + '</button>'
      : '<button class="more" data-act="menu" data-id="' + x.id + '" aria-label="' + t('options') + '">' + ICON_MORE + '</button>';
    return '<div class="task q' + q + (x.done ? ' done' : '') + '">' +
      '<button class="check" data-act="toggle" data-id="' + x.id + '" aria-label="' + (x.done ? t('markUndone') : t('markDone')) + '">' + ICON_CHECK + '</button>' +
      '<div class="tbody" data-act="edit" data-id="' + x.id + '"><div class="ttitle">' + esc(x.title) + '</div>' + metaHTML(x, opts) + '</div>' +
      side + '</div>';
  }
  function taskList(list, opts) {
    if (!list.length) return '';
    return '<div class="tasks">' + list.map(function (x) { return taskRow(x, opts); }).join('') + '</div>';
  }
  function sectionTitle(title, count, cls, extra) {
    return '<div class="section-title ' + (cls || '') + '"><span>' + title + (count != null ? ' <span class="count">' + num(count) + '</span>' : '') + '</span>' + (extra || '') + '</div>';
  }
  function seg(act, current, options) {
    return '<div class="seg">' + options.map(function (o) {
      return '<button data-act="' + act + '" data-arg="' + o[0] + '" class="' + (String(current) === String(o[0]) ? 'on' : '') + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }

  /* ---------- Today ---------- */
  function renderToday() {
    var ref = C.today(), s = S();
    var open = openTasks();
    var inbox = open.filter(function (x) { return !C.isClassified(x); });
    var todays = C.sortTasks(open.filter(function (x) { return C.isClassified(x) && C.isForToday(x, ref); }), s, ref);
    var overdue = todays.filter(function (x) { return C.isOverdue(x, ref); });
    var rest = todays.filter(function (x) { return !C.isOverdue(x, ref); });
    var doneToday = state.tasks.filter(function (x) { return x.done && x.doneAt && C.isoOf(new Date(x.doneAt)) === ref; });
    var q2 = C.sortTasks(open.filter(function (x) { return qOf(x) === 2 && !C.isForToday(x, ref); }), s, ref).slice(0, 3);
    var h = hour();
    var greet = h < 5 ? t('goodNight') : h < 12 ? t('goodMorning') : h < 17 ? t('goodDay') : t('goodEvening');
    var html = '<div class="hdr"><div><h1>' + greet + (s.name ? (isRTL() ? ' ' : ', ') + esc(s.name) : '') + '</h1><div class="sub">' + C.fullDate(ref) + '</div></div></div>';

    if (!state.tasks.length) {
      html += '<div class="card"><b>' + t('welcomeTitle') + '</b>' +
        '<div class="label" style="margin-top:10px"><span>' + t('language') + (s.lang === 'fa' ? ' / Language' : ' / زبان') + '</span></div>' +
        seg('set-lang', s.lang, [['fa', 'فارسی'], ['en', 'English']]) +
        '<div class="label"><span>' + t('calendar') + '</span></div>' +
        seg('set-cal', s.calendar, [['jalali', t('calJalali')], ['gregorian', t('calGregorian')]]) +
        '<p class="small muted" style="margin:6px 0 10px">' + t('welcomeText') + '</p>' +
        '<div class="qpick" style="pointer-events:none">' + [1, 2, 3, 4].map(function (k) {
          return '<button class="qt' + k + '"><b>' + t('q' + k + 'Verb') + '</b><small>' + t('q' + k + 'Name') + '</small></button>';
        }).join('') + '</div>' +
        '<div class="btn-row"><button class="btn primary" data-act="add">' + t('addFirst') + '</button><button class="btn" data-act="samples">' + t('samples') + '</button></div></div>';
      return html;
    }

    var planned = state.meta.lastPlanDate === ref;
    if (!planned && (inbox.length || overdue.length || h < 12)) {
      var why = [];
      if (inbox.length) why.push(t('planWhyInbox', { n: inbox.length }));
      if (overdue.length) why.push(t('planWhyLate', { n: overdue.length }));
      html += '<button class="cta" data-act="plan"><span class="ico">🗓️</span><span><b>' + t('planCta') + '</b><span>' +
        (why.length ? t('planWaiting', { x: why.join(t('and')) }) : t('planPick')) + '</span></span></button>';
    }

    var total = todays.length + doneToday.length;
    var pct = total ? Math.round(doneToday.length / total * 100) : 0;
    var R = 26, CIRC = 2 * Math.PI * R;
    var msg;
    if (!total) msg = t('noneToday');
    else if (!todays.length) msg = t('allDone');
    else if (todays.length > s.dailyLimit) msg = t('heavyDay', { n: todays.length });
    else msg = t('nextStep', { x: esc(todays[0].title) });
    html += '<div class="card progress-card"><div class="ring"><svg width="64" height="64"><circle cx="32" cy="32" r="' + R + '" fill="none" stroke="var(--card-2)" stroke-width="7"/>' +
      '<circle cx="32" cy="32" r="' + R + '" fill="none" stroke="var(--ok)" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + CIRC + '" stroke-dashoffset="' + (CIRC * (1 - pct / 100)) + '"/></svg>' +
      '<div class="pct">' + num(pct) + (isRTL() ? '٪' : '%') + '</div></div><div class="txt"><b>' + t('xOfY', { a: doneToday.length, b: total }) + '</b><div class="small muted">' + msg + '</div></div></div>';

    if (inbox.length) {
      html += sectionTitle(t('unclassified'), inbox.length, '', '<button class="link-btn" data-act="plan-inbox">' + t('classifyNow') + '</button>');
      html += taskList(inbox);
    }
    if (overdue.length) {
      html += sectionTitle(t('overdue'), overdue.length, 'danger');
      html += taskList(overdue, { showQuad: true });
    }
    html += sectionTitle(t('todaysTasks'), rest.length);
    html += rest.length ? taskList(rest, { showQuad: true, hideDate: true })
      : '<div class="tasks"><div class="empty"><span class="big">☀️</span>' + t('emptyToday') + '</div></div>';

    if (q2.length) {
      html += sectionTitle(t('suggestTitle'));
      html += '<p class="small muted" style="margin:-4px 4px 8px">' + t('suggestText') + '</p>';
      html += '<div class="suggest">' + taskList(q2, { suggest: true }) + '</div>';
    }
    if (doneToday.length) {
      html += sectionTitle(t('doneToday'), doneToday.length, '', '<button class="link-btn" data-act="toggle-done">' + (ui.showDone ? t('hide') : t('show')) + '</button>');
      if (ui.showDone) html += taskList(doneToday);
    }
    return html;
  }

  /* ---------- Matrix ---------- */
  function matrixFilter(x) {
    var ref = C.today(), f = ui.matrixFilter;
    if (f === 'all') return true;
    if (f === 'today') return C.isForToday(x, ref);
    var end = f === 'week' ? C.weekEnd(ref) : C.monthEnd(ref);
    return (x.due && x.due <= end) || x.planned === ref;
  }
  function renderMatrix() {
    var s = S(), ref = C.today();
    var open = openTasks();
    var inbox = open.filter(function (x) { return !C.isClassified(x); });
    var list = open.filter(function (x) { return C.isClassified(x) && matrixFilter(x); });
    var html = '<div class="hdr"><div><h1>' + t('matrixTitle') + '</h1><div class="sub">' + t('matrixSub') + '</div></div></div>';
    html += seg('mfilter', ui.matrixFilter, [['all', t('fAll')], ['today', t('fToday')], ['week', t('fWeek')], ['month', t('fMonth')]]);
    if (inbox.length) {
      html += '<div class="banner"><span>📥</span><div>' + t('inboxBanner', { n: inbox.length }) + ' <button class="link-btn" data-act="plan-inbox">' + t('classifyNowLong') + '</button></div></div>';
    }
    html += '<div class="axis"><span>' + t('urgent') + '</span><span>' + t('notUrgent') + '</span></div><div class="matrix-wrap"><div class="axis-v"><span>' + t('important') + '</span><span>' + t('notImportant') + '</span></div><div class="matrix">';
    [1, 2, 3, 4].forEach(function (k) {
      var Q = C.quad(k);
      var items = C.sortTasks(list.filter(function (x) { return qOf(x) === k; }), s, ref);
      var max = ui.expand[k] ? 999 : 5;
      html += '<div class="cell qt' + k + '"><div class="cell-h"><div><b>' + Q.verb + '</b><small>' + Q.name + '</small></div><span class="cell-n">' + num(items.length) + '</span></div><ul>';
      items.slice(0, max).forEach(function (x) {
        var sub = '';
        if (x.due) sub = C.isOverdue(x, ref) ? '<small class="late">' + t('lateShort') + ' · ' + C.relDate(x.due) + '</small>' : '<small>' + C.relDate(x.due) + (x.time ? ' · ' + num(x.time) : '') + '</small>';
        if (x.delegate) sub += '<small>' + t('delegatedTo', { x: esc(x.delegate) }) + '</small>';
        html += '<li data-act="menu" data-id="' + x.id + '">' + esc(x.title) + sub + '</li>';
      });
      html += '</ul>';
      if (items.length > 5) html += '<button class="cell-more" data-act="expand" data-arg="' + k + '">' + (ui.expand[k] ? t('less') : t('moreN', { n: items.length - 5 })) + '</button>';
      if (!items.length) html += '<div class="small" style="color:var(--qc);opacity:.8">' + Q.hint + '</div>';
      html += '<button class="cell-add" data-act="add" data-arg="' + k + '">' + t('add') + '</button></div>';
    });
    html += '</div></div>';
    html += '<div class="card small" style="margin-top:16px">' + t('goldenRule') + '</div>';
    return html;
  }

  /* ---------- Plan (week / month) ---------- */
  function tasksOn(iso) {
    var ref = C.today();
    return state.tasks.filter(function (x) {
      if (x.due === iso) return true;
      if (!x.due && x.planned === iso) return true;
      if (x.done && x.doneAt && C.isoOf(new Date(x.doneAt)) === iso && !x.due) return true;
      if (iso === ref && !x.done && x.planned === ref) return true;
      return false;
    });
  }
  function dayCell(iso) {
    var ref = C.today(), p = C.parts(iso);
    var qs = [];
    tasksOn(iso).forEach(function (x) { if (!x.done) { var q = qOf(x); if (qs.indexOf(q) < 0) qs.push(q); } });
    qs.sort();
    return '<button class="day' + (iso === ref ? ' today' : '') + (iso === ui.planSel ? ' sel' : '') + '" data-act="pday" data-arg="' + iso + '">' +
      (ui.planMode === 'week' ? '<div class="wd">' + C.weekHeaders()[C.weekIndex(iso)] + '</div>' : '') +
      '<div class="dn">' + num(p.d) + '</div><div class="dots">' + qs.slice(0, 4).map(function (q) { return '<i class="qt' + q + '"></i>'; }).join('') + '</div></button>';
  }
  function navRow(title) {
    return '<div class="nav-row"><button class="icon-btn" data-act="pnav" data-arg="-1" aria-label="' + t('prev') + '">' + iconPrev() + '</button><b>' + title +
      '</b><button class="icon-btn" data-act="pnav" data-arg="1" aria-label="' + t('next') + '">' + iconNext() + '</button></div>';
  }
  function renderPlan() {
    var ref = C.today(), s = S();
    var html = '<div class="hdr"><div><h1>' + t('planTitle') + '</h1><div class="sub">' + t('planSub') + '</div></div>' +
      '<button class="hdr-btn" data-act="pgoto-today">' + t('today') + '</button></div>';
    html += seg('pmode', ui.planMode, [['week', t('weekly')], ['month', t('monthly')]]);
    var cells = '';
    if (ui.planMode === 'week') {
      var ws = C.weekStart(ui.planRef);
      for (var i = 0; i < 7; i++) cells += dayCell(C.addDays(ws, i));
      html += navRow(t('rangeTo', { a: C.shortDate(ws), b: C.shortDate(C.addDays(ws, 6)) })) + '<div class="week">' + cells + '</div>';
    } else {
      var ms = C.monthStart(ui.planRef), me = C.monthEnd(ui.planRef), len = C.diffDays(ms, me) + 1;
      html += navRow(C.monthTitle(ms)) + '<div class="month-head">' + C.weekHeaders().map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>';
      for (var b = 0; b < C.weekIndex(ms); b++) cells += '<span></span>';
      for (var d = 0; d < len; d++) cells += dayCell(C.addDays(ms, d));
      html += '<div class="week month">' + cells + '</div>';
      var monthOpen = openTasks().filter(function (x) { return x.due && x.due >= ms && x.due <= me; });
      var monthImportant = monthOpen.filter(function (x) { var q = qOf(x); return q === 1 || q === 2; }).length;
      html += '<div class="card small">' + t('monthSummary', { a: monthOpen.length, b: monthImportant }) + '</div>';
    }
    var sel = ui.planSel;
    var list = C.sortTasks(tasksOn(sel), s, ref);
    var openL = list.filter(function (x) { return !x.done; }), doneL = list.filter(function (x) { return x.done; });
    html += sectionTitle(C.fullDate(sel), openL.length, '', '<button class="link-btn" data-act="add-on" data-arg="' + sel + '">' + t('addOnDay') + '</button>');
    html += openL.length || doneL.length ? taskList(openL.concat(doneL), { showQuad: true, hideDate: true })
      : '<div class="tasks"><div class="empty">' + t('noTasksDay') + '</div></div>';
    var nodate = openTasks().filter(function (x) { return C.isClassified(x) && !x.due && !x.planned; });
    if (nodate.length) {
      html += sectionTitle(t('noDate'), nodate.length);
      html += '<p class="small muted" style="margin:-4px 4px 8px">' + t('noDateHint') + '</p>';
      html += taskList(C.sortTasks(nodate, s, ref), { showQuad: true });
    }
    return html;
  }

  /* ---------- Insights & settings ---------- */
  function streak() {
    var days = {};
    state.tasks.forEach(function (x) { if (x.done && x.doneAt) days[C.isoOf(new Date(x.doneAt))] = 1; });
    var d = C.today(), n = 0;
    if (!days[d]) d = C.addDays(d, -1);
    while (days[d]) { n++; d = C.addDays(d, -1); }
    return n;
  }
  function isStandalone() { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
  function isIOS() { return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function selectRow(key, label, sub, options, current) {
    return '<label class="row"><span class="r-l">' + label + (sub ? '<small>' + sub + '</small>' : '') + '</span><select data-set="' + key + '">' +
      options.map(function (o) { return '<option value="' + o[0] + '"' + (String(current) === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
      '</select></label>';
  }

  function renderMore() {
    var ref = C.today(), s = S();
    var ws = C.addDays(ref, -6);
    var doneWeek = state.tasks.filter(function (x) { return x.done && x.doneAt && C.isoOf(new Date(x.doneAt)) >= ws; });
    var byQ = { 1: 0, 2: 0, 3: 0, 4: 0 };
    doneWeek.forEach(function (x) { if (x.doneQ) byQ[x.doneQ]++; });
    var important = doneWeek.length ? Math.round((byQ[1] + byQ[2]) / doneWeek.length * 100) : 0;
    var html = '<div class="hdr"><div><h1>' + t('moreTitle') + '</h1><div class="sub">' + t('last7') + '</div></div></div>';
    html += '<div class="stats"><div class="stat"><b>' + num(doneWeek.length) + '</b><span>' + t('statDone') + '</span></div>' +
      '<div class="stat"><b>' + num(streak()) + '</b><span>' + t('statStreak') + '</span></div>' +
      '<div class="stat"><b>' + num(important) + (isRTL() ? '٪' : '%') + '</b><span>' + t('statImportant') + '</span></div></div>';

    var maxQ = Math.max(1, byQ[1], byQ[2], byQ[3], byQ[4]);
    html += '<div class="card"><b>' + t('byQuad') + '</b><div class="bars" style="margin-top:10px">' + [1, 2, 3, 4].map(function (k) {
      return '<div class="bar-row qt' + k + '"><span>' + t('q' + k + 'Name') + '</span><div class="bar"><i style="width:' + (byQ[k] / maxQ * 100) + '%"></i></div><span>' + num(byQ[k]) + '</span></div>';
    }).join('') + '</div>';
    var counts = [], maxD = 1;
    for (var i = 6; i >= 0; i--) {
      var d = C.addDays(ref, -i);
      var c = state.tasks.filter(function (x) { return x.done && x.doneAt && C.isoOf(new Date(x.doneAt)) === d; }).length;
      counts.push([d, c]); maxD = Math.max(maxD, c);
    }
    var wsShort = L.weekdaysShort();
    html += '<div class="week-chart">' + counts.map(function (x) {
      return '<div><i style="height:' + (x[1] / maxD * 70) + 'px"></i>' + wsShort[C.weekday(x[0])] + '</div>';
    }).join('') + '</div>';
    html += '<div class="insight">' + insight(doneWeek, byQ) + '</div></div>';

    html += sectionTitle(t('settings'));
    html += '<div class="list">' +
      selectRow('lang', t('language') + (s.lang === 'fa' ? ' / Language' : ' / زبان'), '', [['fa', 'فارسی'], ['en', 'English']], s.lang) +
      selectRow('calendar', t('calendar'), '', [['jalali', t('calJalali')], ['gregorian', t('calGregorian')]], s.calendar) +
      selectRow('weekStart', t('weekStartsOn'), '', [[6, L.weekdays()[6]], [0, L.weekdays()[0]], [1, L.weekdays()[1]]], s.weekStart) +
      '<label class="row"><span class="r-l">' + t('yourName') + '<small>' + t('yourNameSub') + '</small></span><input type="text" data-set="name" value="' + esc(s.name) + '" placeholder="' + t('optional') + '"></label>' +
      selectRow('autoUrgentDays', t('autoUrgent'), t('autoUrgentSub'), [0, 1, 2, 3, 5, 7].map(function (n) { return [n, n === 0 ? t('onlyDeadlineDay') : t('nDays', { n: n })]; }), s.autoUrgentDays) +
      selectRow('dailyLimit', t('dailyLimit'), t('dailyLimitSub'), [3, 5, 7, 10].map(function (n) { return [n, t('nTasks', { n: n })]; }), s.dailyLimit) +
      selectRow('theme', t('theme'), '', [['auto', t('thAuto')], ['light', t('thLight')], ['dark', t('thDark')]], s.theme) +
      (Voice.canRecord() ? '<button class="row" data-act="voice-settings"><span class="r-l">🎙️ ' + t('vTitle') + '<small>' + (Voice.configured() ? providerName(Voice.provider()) + ' ✓' : t('vRowSub')) + '</small></span><span>›</span></button>' : '') +
      '</div>';

    html += sectionTitle(t('notifTitle'));
    html += notifCard();

    if (!N.isNative && /Android/i.test(navigator.userAgent) && CFG.androidApk) {
      html += sectionTitle(t('apkTitle'));
      html += '<div class="list"><a class="row" href="' + CFG.androidApk + '"><span class="r-l">' + t('apkDownload') + '<small>' + t('apkSub') + '</small></span><span>🤖</span></a></div>';
    }
    if (!isStandalone() && !N.isNative) {
      html += sectionTitle(t('installTitle'));
      html += '<div class="card small"><ol class="steps">' + (isIOS() ? t('installIos') : t('installAndroid')) + '</ol></div>';
    }

    if (ACC.available()) {
      html += sectionTitle(t('accTitle'));
      if (!ACC.signedIn()) {
        html += '<div class="card small"><p style="margin:0 0 10px">' + t('accIntro') + '</p><button class="btn primary block" data-act="acc-login">✉️ ' + t('accSignIn') + '</button></div>';
      } else {
        var ls = ACC.lastSync();
        html += '<div class="list">' +
          '<div class="row"><span class="r-l">' + t('accSignedIn') + '<small dir="ltr" style="text-align:start">' + esc(ACC.email()) + '</small></span><span class="badge ok">✓</span></div>' +
          '<button class="row" data-act="acc-sync"><span class="r-l">' + t('accSyncNow') + '<small>' + (syncing ? t('accSyncing') : ls ? t('accLast', { x: C.relDate(C.isoOf(new Date(ls))) + ' ' + num(new Date(ls).toTimeString().slice(0, 5)) }) : '') + '</small></span><span>🔄</span></button>' +
          '<button class="row" data-act="acc-logout"><span class="r-l">' + t('accSignOut') + '<small>' + t('accSignOutSub') + '</small></span><span>↩️</span></button>' +
          '<button class="row" data-act="acc-delete"><span class="r-l" style="color:var(--q1)">' + t('accDelete') + '<small>' + t('accDeleteSub') + '</small></span><span>🗑️</span></button>' +
          '</div>';
      }
    }
    html += sectionTitle(t('data'));
    html += '<div class="list">' +
      '<button class="row" data-act="export"><span class="r-l">' + t('backup') + '<small>' + t('backupSub') + '</small></span><span>⬇️</span></button>' +
      '<button class="row" data-act="import"><span class="r-l">' + t('restore') + '</span><span>⬆️</span></button>' +
      '<button class="row" data-act="clear-done"><span class="r-l">' + t('clearOld') + '<small>' + t('clearOldSub') + '</small></span><span>🧹</span></button>' +
      '<button class="row" data-act="guide"><span class="r-l">' + t('whatIs') + '</span><span>📖</span></button>' +
      '</div>';
    html += '<p class="small muted" style="text-align:center">' + t('localOnly') + '</p>';
    return html;
  }
  function insight(doneWeek, byQ) {
    var stuck = openTasks().filter(function (x) { return (x.postponed || 0) >= 3; });
    if (stuck.length) return t('insStuck', { x: esc(stuck[0].title), n: stuck[0].postponed });
    if (!doneWeek.length) return t('insNone');
    var n = doneWeek.length;
    if (byQ[2] / n < 0.3) return t('insUrgent');
    if ((byQ[3] + byQ[4]) / n > 0.4) return t('insTrivial');
    return t('insGood');
  }

  /* ---------- notifications ---------- */
  function pushSupported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function notifCard() {
    if (N.isNative) return nativeNotifCard();
    var sc = CFG.schedule || {};
    var html = '<div class="card small"><p style="margin:0 0 8px">' + t('notifIntro', { m: num(sc.morning || ''), n: num(sc.noon || ''), e: num(sc.evening || '') }) + '</p>';
    if (!pushSupported()) {
      html += '<div class="banner"><span>ℹ️</span><div>' + (isIOS() && !isStandalone() ? t('notifIosInstall') : t('notifUnsupported')) + '</div></div>';
      return html + '</div>';
    }
    var perm = Notification.permission, sub = state.meta.pushSub;
    if (CFG.pushServer) return html.replace(/<p[^>]*>[\s\S]*?<\/p>/, '<p style="margin:0 0 8px">' + t('notifIntroServer') + '</p>') + serverNotifBody(perm, sub) + '</div>';
    html += '<div class="row" style="padding:6px 0"><span>' + t('status') + '</span>' +
      (perm === 'granted' && sub ? '<span class="badge ok">' + t('stActive') + '</span>' : perm === 'denied' ? '<span class="badge">' + t('stBlocked') + '</span>' : '<span class="badge">' + t('stOff') + '</span>') + '</div>';
    if (perm === 'denied') {
      html += '<p>' + t('notifDenied') + '</p>';
    } else if (!(perm === 'granted' && sub)) {
      html += '<button class="btn primary block" data-act="notif-enable">' + t('notifEnable') + '</button>';
    } else {
      html += '<div class="btn-row"><button class="btn" data-act="notif-test">' + t('notifTest') + '</button><button class="btn" data-act="notif-copy">' + t('notifCopy') + '</button></div>';
      html += '<details style="margin-top:12px"><summary><b>' + t('notifSetupTitle') + '</b></summary><ol class="steps">' +
        '<li>' + t('notifStep1') + '</li><li>' + t('notifStep2') + '</li><li>' + t('notifStep3') + '</li><li>' + t('notifStep4') + '</li></ol>' +
        '<div class="code">' + esc(sub) + '</div></details>';
    }
    return html + '</div>';
  }

  /* ---------- Android app: on-device notifications ---------- */
  var nativePerm = null;
  function refreshNativePerm() {
    N.permission().then(function (p) { nativePerm = p; if (ui.view === 'more') render(); });
  }
  function nativeNotifCard() {
    var s = S();
    var html = '<div class="card small"><p style="margin:0 0 8px">' + t('nativeNotifIntro') + '</p>';
    var granted = nativePerm && nativePerm.display === 'granted';
    html += '<div class="row" style="padding:6px 0"><span>' + t('status') + '</span>' +
      (granted ? '<span class="badge ok">' + t('stActive') + '</span>' : nativePerm && nativePerm.display === 'denied' ? '<span class="badge">' + t('stBlocked') + '</span>' : '<span class="badge">' + t('stOff') + '</span>') + '</div>';
    if (!granted) {
      html += '<button class="btn primary block" data-act="n-enable">' + t('nativeEnable') + '</button>';
      if (nativePerm && nativePerm.display === 'denied') html += '<p>' + t('notifDenied') + '</p>';
      return html + '</div>';
    }
    if (nativePerm.exact && nativePerm.exact !== 'granted') {
      html += '<div class="banner"><span>⏰</span><div>' + t('exactDenied') + ' <button class="link-btn" data-act="n-exact">' + t('exactOpen') + '</button></div></div>';
    }
    html += '<label class="row" style="padding:8px 0"><span>' + t('dailySummaries') + '</span><input type="checkbox" data-set="notifyDaily"' + (s.notifyDaily !== false ? ' checked' : '') + '></label>';
    if (s.notifyDaily !== false) {
      html += '<div class="inline" style="justify-content:space-between">' + ['morning', 'noon', 'evening'].map(function (k) {
        return '<label class="small muted" style="display:flex;flex-direction:column;gap:4px">' + t('t' + k.charAt(0).toUpperCase() + k.slice(1)) +
          '<input type="time" data-set="notify_' + k + '" value="' + (s['notify_' + k] || '') + '"></label>';
      }).join('') + '</div>';
    }
    html += '<label class="row" style="padding:8px 0"><span>' + t('taskReminders') + '</span><input type="checkbox" data-set="notifyTasks"' + (s.notifyTasks !== false ? ' checked' : '') + '></label>';
    html += '<button class="btn block" data-act="n-test">' + t('notifTest') + '</button>';
    return html + '</div>';
  }

  function b64ToU8(b64) {
    var pad = '='.repeat((4 - b64.length % 4) % 4);
    var raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function enableNotifications() {
    Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') { toast(t('notifDeniedToast')); render(); return; }
      return navigator.serviceWorker.ready.then(function (reg) {
        return reg.pushManager.getSubscription().then(function (sub) {
          return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(CFG.vapidPublicKey) });
        }).then(function (sub) {
          state.meta.pushSub = JSON.stringify(sub);
          save(); render();
          if ('periodicSync' in reg) reg.periodicSync.register('daily-summary', { minInterval: 12 * 3600 * 1000 }).catch(function () {});
          if (!CFG.pushServer) { toast(t('notifOn')); sendTest(); return; }
          return pushSync(true).then(function () { render(); toast(t('notifOn')); serverTest(); })
            .catch(function (e) { render(); toast(t('notifServerErr', { x: e.message })); });
        });
      });
    }).catch(function (e) { toast(t('error', { x: e.message })); });
  }
  function serverNotifBody(perm, sub) {
    var s = S(), on = perm === 'granted' && sub, h = '';
    h += '<div class="row" style="padding:6px 0"><span>' + t('status') + '</span>' +
      (on && state.meta.pushReg ? '<span class="badge ok">' + t('stActive') + '</span>' : perm === 'denied' ? '<span class="badge">' + t('stBlocked') + '</span>' : '<span class="badge">' + t('stOff') + '</span>') + '</div>';
    if (perm === 'denied') return h + '<p>' + t('notifDenied') + '</p>';
    if (!on) return h + '<button class="btn primary block" data-act="notif-enable">' + t('notifEnable') + '</button>';
    h += '<label class="row" style="padding:8px 0"><span>' + t('dailySummaries') + '</span><input type="checkbox" data-set="notifyDaily"' + (s.notifyDaily !== false ? ' checked' : '') + '></label>';
    if (s.notifyDaily !== false) {
      h += '<div class="inline" style="justify-content:space-between;margin-bottom:10px">' + ['morning', 'noon', 'evening'].map(function (k) {
        return '<label class="small muted" style="display:flex;flex-direction:column;gap:4px">' + t('t' + k.charAt(0).toUpperCase() + k.slice(1)) +
          '<input type="time" data-set="notify_' + k + '" value="' + (s['notify_' + k] || '') + '"></label>';
      }).join('') + '</div>';
    }
    if (!state.meta.pushReg) h += '<button class="btn primary block" data-act="notif-enable">' + t('notifRetry') + '</button>';
    else h += '<button class="btn block" data-act="notif-test">' + t('notifTest') + '</button>';
    return h;
  }
  /* register this phone with the reminder server (only when something changed, or weekly) */
  var pushSyncTimer = null;
  function pushSync(force) {
    if (!CFG.pushServer || N.isNative || !pushSupported() || Notification.permission !== 'granted') return Promise.resolve(false);
    return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (sub) {
      if (!sub) return false;
      var s = S(), daily = s.notifyDaily !== false;
      var payload = {
        subscription: sub.toJSON(),
        tz: (Intl.DateTimeFormat().resolvedOptions().timeZone) || 'UTC',
        times: { morning: daily ? s.notify_morning || '08:00' : null, noon: daily ? s.notify_noon || '13:00' : null, evening: daily ? s.notify_evening || '21:00' : null },
        lang: s.lang
      };
      var sig = JSON.stringify([CFG.pushServer, payload]);
      var fresh = state.meta.pushReg && state.meta.pushReg.sig === sig && Date.now() - state.meta.pushReg.at < 7 * 864e5;
      if (fresh && !force) return true;
      return fetch(CFG.pushServer.replace(/\/$/, '') + '/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          state.meta.pushSub = JSON.stringify(sub);
          state.meta.pushReg = { sig: sig, at: Date.now() };
          C.saveState(state);
          return true;
        });
    });
  }
  function schedulePushSync() {
    clearTimeout(pushSyncTimer);
    pushSyncTimer = setTimeout(function () { pushSync().catch(function () {}); }, 1500);
  }
  function serverTest() {
    var sub = JSON.parse(state.meta.pushSub || '{}'), h = hour();
    return fetch(CFG.pushServer.replace(/\/$/, '') + '/test', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: sub.endpoint, kind: h < 11 ? 'morning' : h < 18 ? 'noon' : 'evening' }) })
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); toast(t('notifTestSent')); })
      .catch(function (e) { toast(t('notifServerErr', { x: e.message })); });
  }
  function sendTest() {
    if (CFG.pushServer && !N.isNative && state.meta.pushReg) return serverTest();
    navigator.serviceWorker.ready.then(function (reg) {
      var h = hour(), kind = h < 11 ? 'morning' : h < 18 ? 'noon' : 'evening';
      var m = C.summary(state, kind);
      return reg.showNotification(m.title, { body: m.body, tag: 'test', dir: L.dir(), lang: S().lang, icon: 'icons/icon-192.png', badge: 'icons/badge-96.png' });
    }).catch(function (e) { toast(t('error', { x: e.message })); });
  }

  /* ---------- bottom sheet ---------- */
  var sheet = { open: false, render: null, onClose: null };
  sheet.refresh = function () {
    var el = $('.sheet');
    if (!el) return;
    var st = el.scrollTop;
    el.innerHTML = '<div class="grab"></div>' + sheet.render();
    el.scrollTop = st;
  };
  function openSheet(render, onClose) {
    var root = $('#sheet-root');
    sheet.render = render; sheet.onClose = onClose || null;
    if (!sheet.open) {
      sheet.open = true;
      history.pushState({ sheet: true }, '');
      root.innerHTML = '<div class="backdrop" data-act="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true"></div>';
      sheet.refresh();
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { $('.backdrop').classList.add('show'); $('.sheet').classList.add('show'); });
      });
    } else {
      sheet.refresh();
      $('.sheet').scrollTop = 0;
    }
  }
  function closeSheet(fromPop) {
    if (!sheet.open) return;
    sheet.open = false;
    var cb = sheet.onClose; sheet.onClose = null; sheet.render = null;
    var bd = $('.backdrop'), sh = $('.sheet');
    if (bd) bd.classList.remove('show');
    if (sh) sh.classList.remove('show');
    setTimeout(function () { if (!sheet.open) $('#sheet-root').innerHTML = ''; }, 230);
    if (!fromPop && history.state && history.state.sheet) history.back();
    if (cb) cb();
  }
  window.addEventListener('popstate', function () { if (sheet.open) closeSheet(true); });

  /* ---------- task editor ---------- */
  var draft = null;
  function openEditor(task, preset) {
    var isNew = !task;
    draft = JSON.parse(JSON.stringify(task || newTask(preset)));
    draft._isNew = isNew;
    draft._q = isNew ? (preset && preset._q != null ? preset._q : null) : qOf(task);
    draft._qTouched = isNew && draft._q != null;
    draft._cal = false;
    draft._calRef = draft.due || C.today();
    openSheet(renderEditor, function () { draft = null; });
    if (isNew) setTimeout(function () { var i = $('.title-in'); if (i) i.focus(); }, 280);
  }
  function renderEditor() {
    var d = draft, ref = C.today(), s = S();
    var html = '<h2>' + (d._isNew ? t('newTask') : t('editTask')) + '</h2>';
    html += '<div class="field"><input class="title-in" dir="auto" type="text" data-bind="title" value="' + esc(d.title) + '" placeholder="' + t('titlePh') + '" enterkeyhint="done">' +
      '<textarea dir="auto" data-bind="notes" rows="1" placeholder="' + t('notesPh') + '">' + esc(d.notes) + '</textarea></div>';

    html += '<div class="label"><span>' + t('howUrgent') + '</span></div><div class="qpick">' + [1, 2, 3, 4].map(function (k) {
      return '<button class="qt' + k + (d._q === k ? ' on' : '') + '" data-act="ed-q" data-arg="' + k + '"><b>' + t('q' + k + 'Name') + '</b><small>' + t('q' + k + 'Verb') + '</small></button>';
    }).join('') + '</div>';
    var hint = d._q ? t('q' + d._q + 'Hint') : t('classifyLater');
    if ((d._q === 2 || d._q === 4) && d.due && (!d.repeat || d.repeat === 'none') && C.diffDays(ref, d.due) > s.autoUrgentDays) hint += t('willAuto');
    html += '<div class="qpick-hint">' + hint + '</div>';

    if (d._q === 3) html += '<div class="inline"><input type="text" data-bind="delegate" value="' + esc(d.delegate) + '" placeholder="' + t('delegatePh') + '"></div>';

    var lastDay = C.addDays(C.weekStart(ref), 6);
    if (lastDay <= ref) lastDay = C.addDays(lastDay, 7);
    var opts = [['', t('noDate')], [ref, t('today')], [C.addDays(ref, 1), t('tomorrow')], [lastDay, t('endOfWeek')], [C.monthEnd(ref), t('endOfMonth')]];
    var matched = opts.some(function (o) { return (o[0] || null) === (d.due || null); });
    html += '<div class="label"><span>' + t('deadline') + '</span><span>' + (d.due ? C.fullDate(d.due) : '') + '</span></div><div class="chips">' +
      opts.map(function (o) {
        return '<button class="chip' + ((o[0] || null) === (d.due || null) && !d._cal ? ' on' : '') + '" data-act="ed-due" data-arg="' + o[0] + '">' + o[1] + '</button>';
      }).join('') +
      '<button class="chip' + (d._cal || (!matched && d.due) ? ' on' : '') + '" data-act="ed-cal">📅 ' + (!matched && d.due ? C.shortDate(d.due) : t('pickDate')) + '</button></div>';
    if (d._cal) html += calendarHTML();

    if (d.due) {
      html += '<div class="inline"><span class="small muted">' + t('timeOpt') + '</span><input type="time" data-bind="time" value="' + (d.time || '') + '">' +
        (d.time ? '<button class="link-btn" data-act="ed-notime">' + t('removeTime') + '</button>' : '') + '</div>';
    }

    html += '<div class="label"><span>' + t('repeat') + '</span></div><div class="chips">' + REPEAT_KEYS.map(function (k) {
      return '<button class="chip' + ((d.repeat || 'none') === k ? ' on' : '') + '" data-act="ed-repeat" data-arg="' + k + '">' + repLabel(k) + '</button>';
    }).join('') + '</div>';

    html += '<div class="label"><span>' + t('steps') + '</span><span>' + (d.subtasks.length ? num(d.subtasks.filter(function (x) { return x.done; }).length) + '/' + num(d.subtasks.length) : t('stepsHint')) + '</span></div>';
    html += '<div class="field subtasks">' + d.subtasks.map(function (st) {
      return '<div class="sub' + (st.done ? ' done' : '') + '"><button class="check" data-act="ed-sub" data-arg="' + st.id + '">' + ICON_CHECK + '</button><span>' + esc(st.title) + '</span>' +
        '<button class="more" data-act="ed-subdel" data-arg="' + st.id + '" aria-label="' + t('remove') + '">✕</button></div>';
    }).join('') + '<div class="sub"><span style="flex:0;color:var(--muted)">+</span><input type="text" dir="auto" data-bind="newsub" placeholder="' + t('addStep') + '" enterkeyhint="enter"></div></div>';

    html += '<div class="btn-row"><button class="btn primary" data-act="ed-save">' + (d._isNew ? t('addBtn') : t('saveBtn')) + '</button></div>';
    if (!d._isNew) {
      html += '<div class="btn-row">' +
        (d.due && !N.isNative ? '<button class="btn" data-act="ics" data-id="' + d.id + '">' + t('toCalendar') + '</button>' : '') +
        '<button class="btn danger" data-act="delete" data-id="' + d.id + '">' + t('deleteBtn') + '</button></div>';
    }
    return html;
  }
  function calendarHTML() {
    var ref = C.today(), ms = C.monthStart(draft._calRef), me = C.monthEnd(ms), len = C.diffDays(ms, me) + 1;
    var h = '<div class="cal"><div class="cal-h"><button class="icon-btn" data-act="cal-nav" data-arg="-1">' + iconPrev() + '</button><b>' +
      C.monthTitle(ms) + '</b><button class="icon-btn" data-act="cal-nav" data-arg="1">' + iconNext() + '</button></div><div class="cal-g">' +
      C.weekHeaders().map(function (w) { return '<span class="w">' + w + '</span>'; }).join('');
    for (var i = 0; i < C.weekIndex(ms); i++) h += '<span></span>';
    for (var d = 0; d < len; d++) {
      var iso = C.addDays(ms, d);
      h += '<button class="' + (iso === ref ? 't' : '') + (iso === draft.due ? ' s' : '') + '" data-act="cal-pick" data-arg="' + iso + '">' + num(d + 1) + '</button>';
    }
    return h + '</div></div>';
  }
  function saveDraft() {
    var d = draft;
    var title = (d.title || '').trim();
    if (!title) { toast(t('enterTitle')); var i = $('.title-in'); if (i) i.focus(); return; }
    var x = d._isNew ? null : find(d.id);
    var target = x || newTask();
    ['title', 'notes', 'due', 'time', 'repeat', 'delegate', 'subtasks', 'planned'].forEach(function (k) { target[k] = d[k]; });
    target.title = title;
    if (!target.due) target.time = null;
    if (d._qTouched || d._isNew) setQuadrant(target, d._q || 0);
    else if (x && d.due !== x.due) target.noAuto = false;
    if (target.repeat !== 'none' && !target.due) target.due = C.today();
    if ((d._q || 0) !== 3) target.delegate = '';
    if (!x) state.tasks.push(target);
    closeSheet();
    commit();
    toast(d._isNew ? t('added') : t('saved'));
  }


  /* ---------- quick add: speak or type, auto-classify ---------- */
  var qa = null, rec = null;
  var SR = N.hasSpeech ? null : (window.SpeechRecognition || window.webkitSpeechRecognition);
  var canSpeak = !!SR || N.hasSpeech || Voice.canRecord(), userStopped = false, gotResult = false, cloudRec = null;
  function qaClose() { if (cloudRec) { cloudRec.cancel(); cloudRec = null; } stopListening(); qa = null; }
  // Persian on iPhone (and browsers without speech recognition) go through the cloud model
  function needsCloud() { return (qa.speechLang === 'fa' && IOS) || (!SR && !N.hasSpeech); }
  function useCloud() { return Voice.configured() && needsCloud(); }
  var IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var ICON_MIC = '<svg viewBox="0 0 24 24" width="30" height="30"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  function openQuickAdd() {
    qa = { text: '', items: null, listening: false, error: null, speechLang: S().lang };
    openSheet(renderQuickAdd, qaClose);
    setTimeout(function () { var i = $('.qa-text'); if (i && !canSpeak) i.focus(); }, 280);
  }
  function itemQuad(it) {
    if (it.important === null) return 0;
    return C.quadrant({ important: it.important, urgent: it.urgent, due: it.due, repeat: it.repeat, noAuto: (it.qTouched || it.cues.indexOf('notUrgent') >= 0) && !it.urgent }, S());
  }
  function renderQuickAdd() {
    var h = '<h2>' + t('qaTitle') + '</h2>';
    h += '<div class="field"><textarea class="qa-text" dir="auto" data-qa="text" rows="3" placeholder="' + esc(t('qaPh')) + '">' + esc(qa.text) + '</textarea></div>';
    if (canSpeak) {
      h += '<div class="qa-mic-row"><button class="qa-mic' + (qa.listening ? ' on' : '') + '" data-act="qa-mic" aria-label="' + t('qaSpeak') + '"' + (qa.transcribing ? ' disabled style="opacity:.5"' : '') + '>' + ICON_MIC + '</button>' +
        '<div class="qa-mic-txt"><b>' + (qa.transcribing ? t('vTranscribing') : qa.listening ? t('qaListening') : t('qaSpeak')) + '</b>' +
        '<div class="small muted">' + t('qaSpeechLang') + ': ' +
        '<button class="link-btn' + (qa.speechLang === 'fa' ? ' on' : '') + '" data-act="qa-slang" data-arg="fa">فارسی</button> · ' +
        '<button class="link-btn' + (qa.speechLang === 'en' ? ' on' : '') + '" data-act="qa-slang" data-arg="en">English</button></div></div></div>';
    } else {
      h += '<div class="banner"><span>🎙️</span><div>' + t('qaNoSpeech') + '</div></div>';
    }
    if (canSpeak && needsCloud() && !Voice.configured()) {
      h += '<div class="banner"><span>🎙️</span><div>' + t('vNeedSetup') + ' <button class="link-btn" data-act="voice-settings" data-arg="qa">' + t('vSetupBtn') + '</button></div></div>';
    }
    if (qa.error) h += '<div class="banner"><span>⚠️</span><div>' + qa.error + '</div></div>';
    if (qa.speechFailed) h += '<button class="btn primary block" data-act="qa-kbd" style="margin-bottom:12px">⌨️ ' + t('qaKbd') + '</button>';
    h += '<div class="btn-row"><button class="btn" data-act="qa-analyze">✨ ' + t('qaAnalyze') + '</button><button class="btn" data-act="qa-full">' + t('qaFullForm') + '</button></div>';

    if (qa.items === null) {
      h += '<p class="small muted" style="margin-top:14px">' + t('qaTips') + '</p>';
    } else if (!qa.items.length) {
      h += '<div class="empty">' + t('qaEmpty') + '</div>';
    } else {
      h += '<div class="label" style="margin-top:16px"><span>' + t('qaFound', { n: qa.items.length }) + '</span></div>';
      h += qa.items.map(function (it, idx) {
        var q = itemQuad(it), meta = [];
        if (it.due) meta.push('<span>📅 ' + C.relDate(it.due) + '</span>');
        if (it.time) meta.push('<span>' + t('atTime', { t: num(it.time) }) + '</span>');
        if (it.repeat !== 'none') meta.push('<span>↻ ' + repLabel(it.repeat) + '</span>');
        if (it.delegate) meta.push('<span>' + t('delegatedTo', { x: esc(it.delegate) }) + '</span>');
        if (it.guessed && !it.qTouched) meta.push('<span class="badge">' + t('qaGuessed') + '</span>');
        return '<div class="qa-card q' + q + '"><div class="qa-card-h"><input type="text" dir="auto" data-qa="title" data-idx="' + idx + '" value="' + esc(it.title) + '">' +
          '<button class="more" data-act="qa-del" data-arg="' + idx + '" aria-label="' + t('remove') + '">✕</button></div>' +
          (meta.length ? '<div class="tmeta">' + meta.join('') + '</div>' : '') +
          '<div class="qa-quads">' + [1, 2, 3, 4].map(function (k) {
            return '<button class="qt' + k + (q === k ? ' on' : '') + '" data-act="qa-q" data-id="' + idx + '" data-arg="' + k + '">' + t('q' + k + 'Name') + '</button>';
          }).join('') + '</div>' +
          (q === 0 ? '<div class="small muted">' + t('qaUnsortedHint') + '</div>' : '') + '</div>';
      }).join('');
      h += '<button class="btn primary block" style="margin-top:6px" data-act="qa-add">' + t('qaAddAll', { n: qa.items.length }) + '</button>';
    }
    if (canSpeak) h += '<p class="small muted" style="margin-top:12px">' + (useCloud() ? t('vPrivacyShort', { x: providerName(Voice.provider()) }) : t('qaPrivacy')) + '</p>';
    return h;
  }
  function analyze() {
    qa.items = self.TaskParser.parse(qa.text).map(function (r) { r.qTouched = false; return r; });
  }
  /* ---------- optional account (email code) & sync ---------- */
  var syncing = false, syncTimer = null, login = null;
  function runSync(manual) {
    if (!ACC.signedIn()) return Promise.resolve();
    syncing = true; if (ui.view === 'more' && !sheet.open) render();
    return ACC.sync(state).then(function (r) {
      syncing = false;
      if (r.changed) { C.saveState(state); N.reschedule(state); }
      if (r.changed || ui.view === 'more') { if (!sheet.open) render(); }
      if (manual) toast(t('accSynced'));
    }).catch(function (e) {
      syncing = false;
      if (!ACC.signedIn()) toast(t('accExpired'));
      else if (manual) toast(accError(e));
      if (ui.view === 'more' && !sheet.open) render();
    });
  }
  function scheduleSync() {
    if (!ACC.signedIn()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(function () { runSync(false); }, 3000);
  }
  function accError(e) {
    var c = e && e.code;
    if (c === 'network') return t('accNet');
    if (c === 'bad-email') return t('accBadEmail');
    if (c === 'bad-code') return t('accBadCode');
    if (c === 'expired') return t('accExpiredCode');
    if (c === 'too-many') return t('accTooMany');
    if (c === 'email-not-configured' || c === 'accounts-not-configured') return t('accNotReady');
    return t('error', { x: esc(e && e.message || '') });
  }
  function openLogin() {
    login = { step: 'email', email: '', busy: false, error: null };
    openSheet(renderLogin, function () { login = null; });
    setTimeout(function () { var i = $('[data-login="email"]'); if (i) i.focus(); }, 300);
  }
  function renderLogin() {
    var h = '<h2>' + t('accSignIn') + '</h2>';
    if (login.step === 'email') {
      h += '<p class="small">' + t('accEmailIntro') + '</p>' +
        '<div class="field"><input type="email" dir="ltr" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" data-login="email" value="' + esc(login.email) + '" placeholder="name@example.com"></div>';
      if (login.error) h += '<div class="banner"><span>⚠️</span><div>' + login.error + '</div></div>';
      h += '<button class="btn primary block" data-act="acc-send"' + (login.busy ? ' disabled' : '') + '>' + (login.busy ? t('accSending') : t('accSendCode')) + '</button>';
    } else {
      h += '<p class="small">' + t('accCodeSent', { x: '<b dir="ltr">' + esc(login.email) + '</b>' }) + '</p>' +
        '<div class="field"><input type="text" dir="ltr" inputmode="numeric" autocomplete="one-time-code" maxlength="6" data-login="code" placeholder="••••••" style="font-size:26px;letter-spacing:8px;text-align:center"></div>';
      if (login.error) h += '<div class="banner"><span>⚠️</span><div>' + login.error + '</div></div>';
      h += '<button class="btn primary block" data-act="acc-verify"' + (login.busy ? ' disabled' : '') + '>' + (login.busy ? '…' : t('accVerify')) + '</button>' +
        '<div class="btn-row" style="margin-top:10px"><button class="btn" data-act="acc-send">' + t('accResend') + '</button><button class="btn" data-act="acc-change">' + t('accChangeEmail') + '</button></div>';
    }
    h += '<p class="small muted" style="margin-top:14px">' + t('accPrivacy') + '</p>';
    return h;
  }

  /* ---------- cloud voice-to-text settings ---------- */
  var vs = { fromQa: false, status: null, msg: '' };
  function voiceError(e) {
    var st = e && e.status, m = String(e && e.message || '');
    if (!navigator.onLine) return t('micNetwork');
    if (e && e.network) return t('vNet', { x: providerName(Voice.provider()), m: esc(m) });
    if (/location is not supported|not available in your country|unsupported_country|region/i.test(m)) return t('vRegion', { x: providerName(Voice.provider()) });
    if (st === 400 || st === 401 || st === 403) return t('vBadKey', { x: esc(m) });
    if (st === 429) return t('vQuota');
    return t('vErr', { x: esc(m) });
  }
  function providerName(p) { return p === 'gemini' ? 'Google Gemini' : p === 'openai' ? 'OpenAI' : ''; }
  function openVoiceSettings(fromQa) {
    if (fromQa) stopListening();
    vs = { fromQa: !!fromQa && !!qa, status: null, msg: '' };
    openSheet(renderVoice, vs.fromQa ? qaClose : null);
  }
  function renderVoice() {
    var p = Voice.provider();
    var h = '<h2>' + t('vTitle') + '</h2><p class="small">' + t('vIntro') + '</p>';
    h += '<div class="list">' +
      '<label class="row"><span class="r-l">' + t('vProvider') + '</span><select data-voice="provider">' +
      [['', t('vNone')], ['gemini', t('vGemini')], ['openai', 'OpenAI']].map(function (o) {
        return '<option value="' + o[0] + '"' + (p === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select></label>';
    if (p) {
      h += '<label class="row"><span class="r-l">' + t('vKey') + '</span><input type="password" autocomplete="off" autocapitalize="off" spellcheck="false" dir="ltr" data-voice="key" value="' + esc(Voice.key()) + '" placeholder="' + (p === 'gemini' ? 'AIza…' : 'sk-…') + '"></label>';
    }
    h += '</div>';
    if (p) {
      h += '<div class="card small"><b>' + t('vHowTitle') + '</b><ol class="steps">' + t(p === 'gemini' ? 'vHowGemini' : 'vHowOpenai') + '</ol></div>';
      h += '<button class="btn block" data-act="voice-test">' + (vs.status === 'testing' ? '…' : t('vTest')) + '</button>';
      if (vs.status === 'ok') h += '<div class="banner"><span>✅</span><div>' + t('vOk') + '</div></div>';
      if (vs.status === 'bad') h += '<div class="banner"><span>⚠️</span><div>' + vs.msg + '</div></div>';
      h += '<p class="small muted">' + t('vPrivacy', { x: providerName(p) }) + '</p>';
    }
    h += '<button class="btn primary block" data-act="voice-done" style="margin-top:12px">' + (vs.fromQa ? t('vBackToAdd') : t('vDone')) + '</button>';
    return h;
  }

  function startListening() {
    qa.error = null; qa.speechFailed = false;
    if (needsCloud() && !Voice.configured() && Voice.canRecord()) { openVoiceSettings(true); return; }
    if (useCloud()) { startCloud(); return; }
    if (N.hasSpeech) {
      qa.listening = true; sheet.refresh();
      N.listen(qa.speechLang === 'fa' ? 'fa-IR' : 'en-US', t('qaSpeak')).then(function (txt) {
        if (!qa) return;
        if (txt) qa.text = (qa.text.trim() ? qa.text.trim() + '\n' : '') + txt;
        qa.listening = false;
        if (qa.text.trim()) analyze();
        sheet.refresh();
      }).catch(function (e) {
        if (!qa) return;
        qa.listening = false;
        var msg = String(e && (e.code || e.message) || '');
        qa.error = /not-allowed|permission/i.test(msg) ? t('micDenied') : /no match|no speech|7/i.test(msg) ? t('micNoSpeech') : t('error', { x: msg });
        sheet.refresh();
      });
      return;
    }
    var r = rec = new SR();
    rec.lang = qa.speechLang === 'fa' ? 'fa-IR' : 'en-US';
    var android = /Android/i.test(navigator.userAgent);
    // Chrome on Android repeats results in continuous mode; iOS aborts continuous sessions
    rec.continuous = !android && !IOS;
    userStopped = false; gotResult = false;
    rec.interimResults = true;
    var base = qa.text.trim() ? qa.text.trim() + '\n' : '';
    rec.onresult = function (e) {
      gotResult = true;
      var fin = '', inter = '';
      for (var i = 0; i < e.results.length; i++) {
        if (e.results[i].isFinal) fin += e.results[i][0].transcript + ' ';
        else inter += e.results[i][0].transcript;
      }
      qa.text = (base + fin + inter).trim();
      var ta = $('.qa-text'); if (ta) ta.value = qa.text;
    };
    rec.onerror = function (e) {
      if (e.error === 'aborted' && userStopped) return;
      var map = { 'not-allowed': 'micDenied', 'service-not-allowed': 'micService', 'network': 'micNetwork', 'no-speech': 'micNoSpeech', 'language-not-supported': 'micLang', 'aborted': 'micAborted' };
      if (qa) { qa.error = t(map[e.error] || 'error', { x: e.error }); qa.speechFailed = true; }
      if (window.console) console.warn('speech error', e.error);
    };
    rec.onend = function () {
      if (rec === r) rec = null;
      if (!qa) return;
      qa.listening = false;
      if (!gotResult && !qa.error && !qa.text.trim()) { qa.error = t(qa.speechLang === 'fa' ? 'micNoResultFa' : 'micNoResult'); qa.speechFailed = true; }
      if (qa.text.trim()) analyze();
      sheet.refresh();
    };
    try { rec.start(); qa.listening = true; } catch (err) { qa.error = t('error', { x: err.message }); }
    sheet.refresh();
  }
  function startCloud() {
    var r = cloudRec = Voice.record();
    qa.listening = true;
    r.onAutoStop(stopListening);
    r.ready.catch(function (e) {
      if (cloudRec !== r) return;
      cloudRec = null;
      if (!qa) return;
      qa.listening = false;
      qa.error = e && e.name === 'NotAllowedError' ? t('micDenied') : t('error', { x: e && e.message });
      sheet.refresh();
    });
    sheet.refresh();
  }
  function stopCloud() {
    var r = cloudRec; cloudRec = null;
    qa.listening = false; qa.transcribing = true;
    sheet.refresh();
    var lang = qa.speechLang;
    r.stop().then(function (blob) {
      if (!blob) return '';
      return Voice.transcribe(blob, lang);
    }).then(function (txt) {
      if (!qa) return;
      qa.transcribing = false;
      if (txt) { qa.text = (qa.text.trim() ? qa.text.trim() + '\n' : '') + txt; analyze(); }
      else qa.error = t('micNoSpeech');
      sheet.refresh();
    }).catch(function (e) {
      if (!qa) return;
      qa.transcribing = false;
      qa.error = voiceError(e);
      sheet.refresh();
    });
  }
  function stopListening() {
    if (cloudRec && qa) { stopCloud(); return; }
    userStopped = true;
    if (N.hasSpeech && qa && qa.listening) N.stopListening();
    if (!rec) return;
    var r = rec;
    try { r.stop(); } catch (e) { /* already stopped */ }
    // iPhone sometimes never fires 'end' after stop(): don't leave the UI stuck in "listening"
    setTimeout(function () {
      if (rec !== r) return;
      try { r.abort(); } catch (e) { /* ignore */ }
      rec = null;
      if (!qa) return;
      qa.listening = false;
      if (!gotResult && !qa.text.trim()) { qa.error = t(qa.speechLang === 'fa' ? 'micNoResultFa' : 'micNoResult'); qa.speechFailed = true; }
      if (qa.text.trim()) analyze();
      sheet.refresh();
    }, 1200);
  }
  function addParsed() {
    var n = 0;
    qa.items.forEach(function (it) {
      var title = (it.title || '').trim();
      if (!title) return;
      var x = newTask({ title: title, due: it.due, time: it.time, repeat: it.repeat, delegate: it.delegate });
      var q = it.important === null ? 0 : (it.important ? (it.urgent ? 1 : 2) : (it.urgent ? 3 : 4));
      setQuadrant(x, q);
      // only switch off auto-urgency if the user said "not urgent" or picked the quadrant by hand
      if (!it.qTouched && it.cues.indexOf('notUrgent') < 0) x.noAuto = false;
      if (q !== 3 && q !== 0) x.delegate = '';
      state.tasks.push(x); n++;
    });
    closeSheet(); commit();
    toast(t('qaAddedN', { n: n }));
  }

  /* ---------- task menu ---------- */
  function openMenu(id) {
    openSheet(function () {
      var x = find(id);
      if (!x) return '';
      var q = qOf(x), ref = C.today();
      var h = '<div class="menu-title">' + esc(x.title) + '</div>';
      h += '<div class="label"><span>' + t('moveInMatrix') + '</span></div><div class="move-grid">' + [1, 2, 3, 4].map(function (k) {
        return '<button class="qt' + k + (q === k ? ' on' : '') + '" data-act="move" data-id="' + id + '" data-arg="' + k + '">' + t('q' + k + 'Name') + '</button>';
      }).join('') + '</div>';
      h += '<div class="menu">' +
        (!x.done ? '<button data-act="toggle" data-id="' + id + '"><span class="mi">✅</span>' + t('markDone') + '</button>' : '') +
        (!x.done && !C.isForToday(x, ref) ? '<button data-act="today" data-id="' + id + '"><span class="mi">☀️</span>' + t('doToday') + '</button>' : '') +
        (!x.done && C.isForToday(x, ref) ? '<button data-act="postpone" data-id="' + id + '"><span class="mi">⏭️</span>' + t('postpone') + '</button>' : '') +
        '<button data-act="edit" data-id="' + id + '"><span class="mi">✏️</span>' + t('editDetails') + '</button>' +
        (x.due && !N.isNative ? '<button data-act="ics" data-id="' + id + '"><span class="mi">📆</span>' + t('addToCal') + '</button>' : '') +
        '<button class="danger" data-act="delete" data-id="' + id + '"><span class="mi">🗑️</span>' + t('deleteBtn') + '</button></div>';
      if ((x.postponed || 0) >= 3) h += '<p class="small muted">' + t('stuckHint', { n: x.postponed }) + '</p>';
      return h;
    });
  }

  /* ---------- daily planning (step by step) ---------- */
  var plan = null;
  function startPlan(onlyInbox) {
    var ref = C.today(), open = openTasks();
    var items = open.filter(function (x) { return !C.isClassified(x); }).map(function (x) { return { type: 'classify', id: x.id }; });
    if (!onlyInbox) {
      C.sortTasks(open.filter(function (x) { return C.isClassified(x) && C.isOverdue(x, ref); }), S(), ref)
        .forEach(function (x) { items.push({ type: 'overdue', id: x.id }); });
      items.push({ type: 'pick' });
    }
    if (!items.length) { toast(t('nothingToClassify')); return; }
    plan = { items: items, i: 0, onlyInbox: !!onlyInbox };
    openSheet(renderPlanStep, function () { plan = null; });
  }
  function planNext() {
    plan.i++;
    save(); render();
    if (plan.i >= plan.items.length) { finishPlan(); return; }
    sheet.refresh();
  }
  function finishPlan() {
    var onlyInbox = plan && plan.onlyInbox;
    if (!onlyInbox) state.meta.lastPlanDate = C.today();
    save();
    closeSheet();
    render();
    toast(onlyInbox ? t('classifyDone') : t('planReady'));
  }
  function renderPlanStep() {
    var it = plan.items[plan.i], n = plan.items.length;
    var h = '<div class="plan-progress"><i style="width:' + ((plan.i + 1) / n * 100) + '%"></i></div>';
    h += '<div class="small muted" style="text-align:center">' + t('ofN', { a: plan.i + 1, b: n }) + '</div>';
    var x = it.id ? find(it.id) : null;
    if (it.id && !x) { setTimeout(planNext); return h; }
    if (it.type === 'classify') {
      h += '<div class="plan-step"><span class="chip-tag qt0">' + t('q0Name') + '</span><div class="ttl">' + esc(x.title) + '</div><div class="why">' + t('whereGoes') + '</div></div>';
      h += '<div class="qpick">' + [1, 2, 3, 4].map(function (k) {
        return '<button class="qt' + k + '" data-act="plan-q" data-arg="' + k + '"><b>' + t('q' + k + 'Name') + '</b><small>' + t('q' + k + 'Verb') + '</small></button>';
      }).join('') + '</div>';
      h += '<div class="btn-row"><button class="btn" data-act="plan-skip">' + t('later') + '</button><button class="btn danger" data-act="plan-del">' + t('deleteIt') + '</button></div>';
    } else if (it.type === 'overdue') {
      h += '<div class="plan-step"><span class="chip-tag qt1">' + t('daysLate', { n: C.diffDays(x.due, C.today()) }) + '</span><div class="ttl">' + esc(x.title) + '</div><div class="why">' +
        ((x.postponed || 0) >= 2 ? t('stuckPlan') : t('whatNow')) + '</div></div>';
      h += '<div class="plan-actions"><button class="btn primary" data-act="plan-today">' + t('illDoToday') + '</button><button class="btn" data-act="plan-tomorrow">' + t('tomorrowIt') + '</button>' +
        '<button class="btn" data-act="plan-done">' + t('wasDone') + '</button><button class="btn danger" data-act="plan-del">' + t('notNeeded') + '</button></div>';
    } else {
      var ref = C.today(), s = S();
      var todays = openTasks().filter(function (y) { return C.isClassified(y) && C.isForToday(y, ref); });
      var cands = C.sortTasks(openTasks().filter(function (y) { var q = qOf(y); return (q === 1 || q === 2) && !C.isForToday(y, ref); }), s, ref).slice(0, 8);
      h += '<div class="plan-step"><div class="ttl">' + t('pickToday') + '</div><div class="why">' + t('youHaveN', { n: todays.length }) +
        (todays.length > s.dailyLimit ? t('overLimit') : t('addImportant')) + '</div></div>';
      h += cands.length ? '<div class="suggest">' + taskList(cands, { suggest: true, showQuad: true }) + '</div>' : '<div class="empty">' + t('noMoreImportant') + '</div>';
      h += '<div class="btn-row"><button class="btn primary" data-act="plan-finish">' + t('letsGo') + '</button></div>';
    }
    return h;
  }

  /* ---------- phone calendar (.ics) & backup ---------- */
  function icsEsc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function download(name, text, type) {
    if (N.hasFiles) { N.shareFile(name, text).catch(function (e) { toast(t('error', { x: e.message })); }); return; }
    var blob = new Blob([text], { type: type });
    var file;
    try { file = new File([blob], name, { type: type }); } catch (e) { file = null; }
    if (file && navigator.canShare && navigator.canShare({ files: [file] }) && /Android|iPhone|iPad/.test(navigator.userAgent)) {
      navigator.share({ files: [file], title: name }).catch(function () {});
      return;
    }
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  }
  function exportICS(x) {
    var d = x.due.replace(/-/g, '');
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    var Ls = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Olaviat//EN', 'BEGIN:VEVENT', 'UID:' + x.id + '@olaviat', 'DTSTAMP:' + stamp];
    if (x.time) {
      var endH = Math.min(23, +x.time.slice(0, 2) + 1);
      Ls.push('DTSTART:' + d + 'T' + x.time.replace(':', '') + '00', 'DTEND:' + d + 'T' + (endH < 10 ? '0' : '') + endH + x.time.slice(3) + '00');
    } else {
      Ls.push('DTSTART;VALUE=DATE:' + d, 'DTEND;VALUE=DATE:' + C.addDays(x.due, 1).replace(/-/g, ''));
    }
    Ls.push('SUMMARY:' + icsEsc(x.title));
    if (x.notes) Ls.push('DESCRIPTION:' + icsEsc(x.notes));
    if (x.repeat === 'daily') Ls.push('RRULE:FREQ=DAILY');
    if (x.repeat === 'weekly') Ls.push('RRULE:FREQ=WEEKLY');
    if (x.repeat === 'monthly' && S().calendar === 'gregorian') Ls.push('RRULE:FREQ=MONTHLY');
    Ls.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(x.title), 'TRIGGER:' + (x.time ? '-PT15M' : 'PT9H'), 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR');
    download('task.ics', Ls.join('\r\n'), 'text/calendar');
  }
  function exportData() {
    download('task-management-backup-' + C.today() + '.json', JSON.stringify(state, null, 1), 'application/json');
  }
  function importData() {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'application/json,.json';
    inp.onchange = function () {
      var f = inp.files[0]; if (!f) return;
      f.text().then(function (txt) {
        var s = JSON.parse(txt);
        if (!s || !Array.isArray(s.tasks)) throw new Error(t('invalidFile'));
        if (!confirm(t('replaceConfirm', { n: s.tasks.length }))) return;
        var d = C.defaultState();
        s.settings = Object.assign(d.settings, s.settings || {});
        s.meta = Object.assign(d.meta, s.meta || {}, { pushSub: state.meta.pushSub });
        state = s; applyLocale(); commit(); toast(t('restored'));
      }).catch(function (e) { toast(t('error', { x: e.message })); });
    };
    inp.click();
  }
  function addSamples() {
    var ref = C.today();
    var list = [
      [{ title: t('s1'), due: ref }, 1],
      [{ title: t('s2'), due: ref, repeat: 'daily', time: '07:30' }, 2],
      [{ title: t('s3'), due: ref, repeat: 'daily' }, 2],
      [{ title: t('s4'), due: C.monthEnd(ref), repeat: 'monthly' }, 2],
      [{ title: t('s5'), subtasks: [{ id: uid(), title: t('s5a'), done: false }, { id: uid(), title: t('s5b'), done: false }] }, 2],
      [{ title: t('s6'), planned: ref }, 3],
      [{ title: t('s7') }, 4],
      [{ title: t('s8') }, 0]
    ];
    list.forEach(function (x) { var n = newTask(x[0]); setQuadrant(n, x[1]); state.tasks.push(n); });
    commit();
    toast(t('samplesAdded'));
  }
  function showGuide() {
    openSheet(function () {
      return '<h2>' + t('guideTitle') + '</h2><p class="small">' + t('guideIntro') + '</p>' +
        [1, 2, 3, 4].map(function (k) {
          return '<div class="card qt' + k + '" style="background:var(--qbg)"><b style="color:var(--qc)">' + t('q' + k + 'Name') + ' → ' + t('q' + k + 'Verb') +
            '</b><div class="small">' + t('q' + k + 'Desc') + '</div></div>';
        }).join('') +
        '<p class="small">' + t('guideTips') + '</p><button class="btn primary block" data-act="close-sheet">' + t('gotIt') + '</button>';
    });
  }

  /* ---------- render ---------- */
  function render() {
    var v = ui.view;
    var html = v === 'today' ? renderToday() : v === 'matrix' ? renderMatrix() : v === 'plan' ? renderPlan() : renderMore();
    $('#view').innerHTML = html;
    document.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('on', b.dataset.view === v); });
  }
  function applyLocale() {
    C.setLocale(S());
    var de = document.documentElement;
    de.lang = S().lang;
    de.dir = L.dir();
    document.title = t('appName');
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.dataset.i18n); });
    $('#fab').setAttribute('aria-label', t('newTask'));
    var th = S().theme;
    if (th === 'auto') de.removeAttribute('data-theme'); else de.setAttribute('data-theme', th);
  }

  /* ---------- events ---------- */
  function setSetting(k, v) {
    var numeric = { autoUrgentDays: 1, dailyLimit: 1, weekStart: 1 };
    S()[k] = numeric[k] ? +v : String(v).trim();
    save(); applyLocale(); render();
  }
  var actions = {
    'add': function (id, arg) { if (arg) openEditor(null, { _q: +arg }); else openQuickAdd(); },
    'qa-mic': function () { if (qa.transcribing) return; if (qa.listening) stopListening(); else startListening(); },
    'voice-settings': function (id, arg) { openVoiceSettings(arg === 'qa'); },
    'acc-login': openLogin,
    'acc-send': function () {
      var inp = $('[data-login="email"]');
      if (inp) login.email = inp.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(login.email)) { login.error = t('accBadEmail'); sheet.refresh(); return; }
      login.busy = true; login.error = null; sheet.refresh();
      ACC.start(login.email, S().lang).then(function () {
        if (!login) return;
        login.busy = false; login.step = 'code'; sheet.refresh();
        toast(t('accCodeToast'));
        setTimeout(function () { var i = $('[data-login="code"]'); if (i) i.focus(); }, 200);
      }).catch(function (e) { if (!login) return; login.busy = false; login.error = accError(e); sheet.refresh(); });
    },
    'acc-change': function () { login.step = 'email'; login.error = null; sheet.refresh(); },
    'acc-verify': function () {
      var code = (($('[data-login="code"]') || {}).value || '').replace(/[^0-9۰-۹٠-٩]/g, '')
        .replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); }).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); });
      if (code.length !== 6) { login.error = t('accBadCode'); sheet.refresh(); return; }
      login.busy = true; login.error = null; sheet.refresh();
      ACC.verify(login.email, code).then(function () {
        closeSheet(); toast(t('accWelcome'));
        return runSync(false);
      }).then(function () { render(); })
        .catch(function (e) { if (!login) return; login.busy = false; login.error = accError(e); sheet.refresh(); });
    },
    'acc-sync': function () { runSync(true); },
    'acc-logout': function () {
      if (!confirm(t('accSignOutConfirm'))) return;
      runSync(false).then(function () { return ACC.logout(); }).then(function () { render(); toast(t('accSignedOut')); });
    },
    'acc-delete': function () {
      if (!confirm(t('accDeleteConfirm'))) return;
      ACC.deleteAccount().then(function () { render(); toast(t('accDeleted')); }).catch(function (e) { toast(accError(e)); });
    },
    'voice-test': function () {
      var p = Voice.provider(), k = Voice.key();
      if (!p || !k) { toast(t('vNeedKey')); return; }
      vs.status = 'testing'; sheet.refresh();
      Voice.test(p, k).then(function () { vs.status = 'ok'; }).catch(function (e) { vs.status = 'bad'; vs.msg = voiceError(e); }).then(function () { sheet.refresh(); });
    },
    'voice-done': function () { if (vs.fromQa && qa) openSheet(renderQuickAdd, qaClose); else closeSheet(); render(); },
    'qa-slang': function (id, arg) { qa.speechLang = arg; stopListening(); sheet.refresh(); },
    'qa-kbd': function () { var ta = $('.qa-text'); if (ta) { ta.focus(); toast(t('qaKbdHint')); } },
    'qa-analyze': function () { stopListening(); analyze(); sheet.refresh(); },
    'qa-full': function () { var txt = qa.text.trim(); stopListening(); qa = null; openEditor(null, txt ? { title: txt } : null); },
    'qa-del': function (id, arg) { qa.items.splice(+arg, 1); sheet.refresh(); },
    'qa-q': function (id, arg) {
      var it = qa.items[+id], k = +arg;
      it.important = k === 1 || k === 2; it.urgent = k === 1 || k === 3; it.qTouched = true; sheet.refresh();
    },
    'qa-add': addParsed,
    'add-on': function (id, arg) { openEditor(null, { due: arg }); },
    'edit': function (id) { var x = find(id); if (x) openEditor(x); },
    'menu': function (id) { openMenu(id); },
    'toggle': function (id) {
      var x = find(id); if (!x) return;
      snapshot();
      if (x.done) { uncomplete(x); commit(); return; }
      complete(x);
      if (sheet.open && !plan) closeSheet();
      commit();
      if (navigator.vibrate) navigator.vibrate(15);
      toast(x.repeat !== 'none' ? t('doneNext', { x: C.relDate(C.nextDue(x)) }) : t('done'), true);
    },
    'today': function (id) { var x = find(id); if (!x) return; planToday(x); if (sheet.open && !plan) closeSheet(); commit(); toast(t('addedToday')); },
    'postpone': function (id) { var x = find(id); if (!x) return; snapshot(); postpone(x); closeSheet(); commit(); toast(t('movedTomorrow'), true); },
    'move': function (id, arg) { var x = find(id); if (!x) return; setQuadrant(x, arg); closeSheet(); commit(); toast(t('movedTo', { x: t('q' + arg + 'Name') })); },
    'delete': function (id) { var x = find(id); if (!x) return; snapshot(); removeTask(x); closeSheet(); commit(); toast(t('deleted'), true); },
    'undo': function () {
      if (!undoSnap) return; state.tasks = JSON.parse(undoSnap); undoSnap = null; commit();
      $('#toast').classList.remove('show');
    },
    'ics': function (id) { var x = (draft && draft.id === id) ? draft : find(id); if (x && x.due) exportICS(x); },
    'close-sheet': function () { closeSheet(); },
    'samples': addSamples,
    'set-lang': function (id, arg) {
      // on the welcome screen, switching language also picks that language's usual calendar and week start
      S().calendar = arg === 'fa' ? 'jalali' : 'gregorian';
      S().weekStart = arg === 'fa' ? 6 : 1;
      setSetting('lang', arg);
    },
    'set-cal': function (id, arg) { setSetting('calendar', arg); },
    'plan': function () { startPlan(false); },
    'plan-inbox': function () { startPlan(true); },
    'toggle-done': function () { ui.showDone = !ui.showDone; render(); },
    'mfilter': function (id, arg) { ui.matrixFilter = arg; render(); },
    'expand': function (id, arg) { ui.expand[arg] = !ui.expand[arg]; render(); },
    'pmode': function (id, arg) { ui.planMode = arg; render(); },
    'pnav': function (id, arg) {
      var n = +arg, week = ui.planMode === 'week';
      ui.planRef = week ? C.addDays(ui.planRef, 7 * n) : C.addMonths(C.monthStart(ui.planRef), n);
      var start = week ? C.weekStart(ui.planRef) : C.monthStart(ui.planRef);
      var end = week ? C.weekEnd(ui.planRef) : C.monthEnd(ui.planRef);
      ui.planSel = (C.today() >= start && C.today() <= end) ? C.today() : start;
      render();
    },
    'pday': function (id, arg) { ui.planSel = arg; render(); },
    'pgoto-today': function () { ui.planRef = ui.planSel = C.today(); render(); },
    'export': exportData,
    'import': importData,
    'clear-done': function () {
      var lim = Date.now() - 30 * 86400000;
      var n = state.tasks.filter(function (x) { return x.done && x.doneAt < lim; }).length;
      if (!n) { toast(t('nothingOld')); return; }
      if (!confirm(t('clearConfirm', { n: n }))) return;
      state.tasks = state.tasks.filter(function (x) { return !(x.done && x.doneAt < lim); }); commit(); toast(t('cleared'));
    },
    'guide': showGuide,
    'notif-enable': enableNotifications,
    'n-enable': function () { N.requestPermission().then(function () { refreshNativePerm(); N.reschedule(state); }); },
    'n-exact': function () { N.openExactAlarmSettings().then(refreshNativePerm); },
    'n-test': function () {
      var h = hour(), m = C.summary(state, h < 11 ? 'morning' : h < 18 ? 'noon' : 'evening');
      C.setLocale(S());
      N.testNotification(m.title, m.body).then(function () { toast(t('testSent')); }).catch(function (e) { toast(t('error', { x: e.message })); });
    },
    'notif-test': sendTest,
    'notif-copy': function () {
      var txt = state.meta.pushSub || '';
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { toast(t('copied')); })
        .catch(function () { toast(t('copyFail')); });
    },
    // editor
    'ed-q': function (id, arg) { draft._q = +arg; draft._qTouched = true; sheet.refresh(); },
    'ed-due': function (id, arg) { draft.due = arg || null; draft._cal = false; if (!draft.due) { draft.time = null; draft.repeat = 'none'; } sheet.refresh(); },
    'ed-cal': function () { draft._cal = !draft._cal; draft._calRef = draft.due || C.today(); sheet.refresh(); },
    'cal-nav': function (id, arg) { draft._calRef = C.addMonths(C.monthStart(draft._calRef), +arg); sheet.refresh(); },
    'cal-pick': function (id, arg) { draft.due = arg; draft._cal = false; sheet.refresh(); },
    'ed-notime': function () { draft.time = null; sheet.refresh(); },
    'ed-repeat': function (id, arg) { draft.repeat = arg; if (arg !== 'none' && !draft.due) draft.due = C.today(); sheet.refresh(); },
    'ed-sub': function (id, arg) { draft.subtasks.forEach(function (s) { if (s.id === arg) s.done = !s.done; }); syncSubs(); sheet.refresh(); },
    'ed-subdel': function (id, arg) { draft.subtasks = draft.subtasks.filter(function (s) { return s.id !== arg; }); sheet.refresh(); },
    'ed-save': saveDraft,
    // planning
    'plan-q': function (id, arg) { var x = find(plan.items[plan.i].id); if (x) setQuadrant(x, arg); planNext(); },
    'plan-skip': function () { planNext(); },
    'plan-del': function () { var x = find(plan.items[plan.i].id); if (x) removeTask(x); planNext(); },
    'plan-today': function () { var x = find(plan.items[plan.i].id); if (x) { x.due = C.today(); x.noAuto = false; } planNext(); },
    'plan-tomorrow': function () { var x = find(plan.items[plan.i].id); if (x) postpone(x); planNext(); },
    'plan-done': function () { var x = find(plan.items[plan.i].id); if (x) complete(x); planNext(); },
    'plan-finish': finishPlan
  };
  // ticking steps on an existing task saves right away
  function syncSubs() {
    if (draft._isNew) return;
    var x = find(draft.id);
    if (x) { x.subtasks = JSON.parse(JSON.stringify(draft.subtasks)); save(); render(); }
  }

  document.addEventListener('click', function (e) {
    var v = e.target.closest('[data-view]');
    if (v) { ui.view = v.dataset.view; render(); window.scrollTo(0, 0); return; }
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var fn = actions[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el.dataset.id, el.dataset.arg); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || !login || !e.target.dataset.login) return;
    e.preventDefault();
    actions[e.target.dataset.login === 'email' ? 'acc-send' : 'acc-verify']();
  });
  document.addEventListener('input', function (e) {
    if (e.target.dataset.voice === 'key') { Voice.setKey(e.target.value); return; }
    var qk = e.target.dataset.qa;
    if (qk && qa) {
      if (qk === 'text') qa.text = e.target.value;
      else if (qk === 'title' && qa.items) qa.items[+e.target.dataset.idx].title = e.target.value;
      return;
    }
    var k = e.target.dataset.bind;
    if (k && draft && k !== 'newsub') {
      draft[k] = e.target.value || (k === 'time' ? null : '');
      if (e.target.tagName === 'TEXTAREA') { e.target.style.height = 'auto'; e.target.style.height = e.target.scrollHeight + 'px'; }
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || !draft) return;
    var k = e.target.dataset.bind;
    if (k === 'newsub') {
      e.preventDefault();
      var v = e.target.value.trim(); if (!v) return;
      draft.subtasks.push({ id: uid(), title: v, done: false });
      syncSubs(); sheet.refresh();
      var i = $('[data-bind="newsub"]'); if (i) i.focus();
    } else if (k === 'title') { e.preventDefault(); e.target.blur(); if (draft._isNew && draft._q) saveDraft(); }
  });
  document.addEventListener('change', function (e) {
    var vk = e.target.dataset.voice;
    if (vk) {
      if (vk === 'provider') { Voice.setProvider(e.target.value); vs.status = null; }
      else { Voice.setKey(e.target.value); return; }
      sheet.refresh();
      return;
    }
    var k = e.target.dataset.set;
    if (!k) return;
    if (e.target.type === 'checkbox') { S()[k] = e.target.checked; save(); render(); return; }
    setSetting(k, e.target.value);
  });

  // when the app comes back to the foreground (e.g. the next day), refresh
  var lastDay = C.today();
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible' || sheet.open) return;
    C.loadState().then(function (s) {
      state = s;
      if (C.today() !== lastDay) { lastDay = ui.planRef = ui.planSel = C.today(); }
      applyLocale(); render();
      if (N.isNative) refreshNativePerm();
      runSync(false);
    });
  });
  window.addEventListener('online', function () { runSync(false); });

  /* ---------- start ---------- */
  var params = new URLSearchParams(location.search);
  if (params.get('view')) ui.view = params.get('view');

  C.loadState().then(function (s) {
    state = s;
    applyLocale();
    render();
    N.reschedule(state);
    if (N.isNative) refreshNativePerm();
    pushSync().catch(function () {});
    runSync(false);
    ACC.checkServer().then(function (changed) { if (changed && ui.view === 'more' && !sheet.open) render(); });
    if (params.get('plan') === '1' && state.meta.lastPlanDate !== C.today()) startPlan(false);
    else if (params.get('add') === '1') openQuickAdd();
    if (params.toString()) history.replaceState(null, '', location.pathname);
  }).catch(function (e) {
    $('#view').innerHTML = '<div class="card">' + esc(t('loadError', { x: e.message })) + '</div>';
  });

  if ('serviceWorker' in navigator && !N.isNative) {
    navigator.serviceWorker.register('sw.js').catch(function (e) { console.warn('SW', e); });
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
})();
