/* Natural-language task parser (Persian + English): splits spoken/typed text into tasks and
   detects deadline, time, repetition, delegation, importance and urgency. Runs fully on the device. */
(function (root) {
  'use strict';
  var C = root.Core, J = root.Jalali;

  // letters (incl. ZWNJ) for word boundaries — no lookbehind, for older Safari
  var LET = 'a-z0-9\\u0600-\\u06FF\\u200C';
  function W(alts, flags) {
    return new RegExp('(^|[^' + LET + '])(' + alts + ')(?=$|[^' + LET + '])', flags || 'i');
  }
  function normalize(s) {
    return String(s || '')
      .replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); })
      .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
      .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ـ/g, '')
      .replace(/[ \t]+/g, ' ').trim();
  }

  var NUM_WORDS = {
    'یک': 1, 'یه': 1, 'دو': 2, 'سه': 3, 'چهار': 4, 'پنج': 5, 'شش': 6, 'شیش': 6, 'هفت': 7, 'هشت': 8, 'نه': 9, 'ده': 10, 'یازده': 11, 'دوازده': 12,
    'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10, 'eleven': 11, 'twelve': 12
  };
  var NUMW = Object.keys(NUM_WORDS).sort(function (a, b) { return b.length - a.length; }).join('|');
  function toNum(x) { return /^\d+$/.test(x) ? +x : NUM_WORDS[String(x).toLowerCase()]; }

  /* ---------- splitting into separate tasks ---------- */
  var SPLIT = new RegExp('\\n|[.؛;!?؟]+(?:\\s|$)|' +
    W('و بعدش|بعدش|و بعد از اون|بعد از اون|و همچنین|همچنین|یه کار دیگه|یک کار دیگه|کار بعدی|و بعد|and then|after that|also|next task|another task|then').source, 'gi');
  function split(text) {
    var parts = [], last = 0, m;
    SPLIT.lastIndex = 0;
    while ((m = SPLIT.exec(text))) {
      parts.push(text.slice(last, m.index + (m[1] ? m[1].length : 0)));
      last = m.index + m[0].length;
      if (m[0] === '') SPLIT.lastIndex++;
    }
    parts.push(text.slice(last));
    return parts.map(function (p) { return p.trim(); }).filter(function (p) { return p.replace(/[\s،,]/g, '').length > 1; });
  }

  /* ---------- cue lists ---------- */
  var NOT_IMPORTANT = W('مهم نیست|اهمیتی نداره|اهمیت نداره|زیاد مهم نیست|خیلی مهم نیست|غیر ?مهم|بی‌اهمیت|بی اهمیت|not important|unimportant|not a priority|low priority|doesn\'?t matter|no big deal');
  var IMPORTANT = W('خیلی مهمه|خیلی مهم|مهمه|مهم|ضروریه|ضروری|حیاتیه|حیاتی|اولویت(?: ?دار(?:ه)?)?|واجبه|واجب|حتماً|حتما|very important|important|crucial|critical|essential|high priority|priority|must');
  var NOT_URGENT = W('فوری نیست|عجله(?:\u200c| )?ای نیست|عجله نیست|عجله نداره|سر فرصت|هر وقت شد|هر وقت|بعداً|بعدا|یه روزی|not urgent|no rush|no hurry|whenever|someday|eventually|at some point');
  var URGENT = W('خیلی فوریه|خیلی فوری|فوریه|فوری|فوراً|فورا|همین الان|الان|سریع|عجله(?: ?دار(?:ه|م))?|هر چه زودتر|هرچه زودتر|زود|اورژانسی|urgent|urgently|asap|right away|immediately|right now|now|quickly|in a hurry|rush');
  // light topic hints, used only as a guess when nothing explicit was said
  var LIKELY_IMPORTANT = W('دکتر|پزشک|دندون ?پزشک|دندانپزشک|بیمارستان|دارو|بیمه|قبض|مالیات|اجاره|قسط|وام|بانک|امتحان|آزمون|پروژه|جلسه|قرارداد|گزارش|مصاحبه|ارائه|ورزش|باشگاه|مطالعه|درس|پایان ?نامه|مشتری|ددلاین|خانواده|مادر|پدر|doctor|dentist|hospital|medicine|insurance|bill|tax|rent|loan|bank|exam|test|project|meeting|contract|report|interview|presentation|exercise|gym|workout|study|thesis|client|deadline|family|mom|dad');
  var LIKELY_TRIVIAL = W('اینستاگرام|اینستا|تلگرام|توییتر|یوتیوب|سریال|فیلم|بازی|گیم|شبکه(?:‌| )?های اجتماعی|شبکه اجتماعی|گشت ?زدن|instagram|twitter|tiktok|youtube|netflix|series|tv|game|gaming|social media|scroll(?:ing)?');

  /* ---------- delegation ---------- */
  var DELEGATE = [
    // به علی بسپار / به علی بگو / به علی بگم
    new RegExp('(^|[^' + LET + '])به\\s+((?:آقای|خانم|دکتر)?\\s*[^\\s،,]+)\\s+(?:بسپار(?:م|ش|مش)?|بسپرم|بگو|بگم|واگذار(?:\\s*کن)?)(?=$|[^' + LET + '])', 'i'),
    // بسپار به علی / واگذار کن به علی / بده به علی
    new RegExp('(^|[^' + LET + '])(?:بسپار(?:ش)?|بسپرش|واگذار(?:ش)?\\s*کن)\\s+به\\s+((?:آقای|خانم|دکتر)?\\s*[^\\s،,]+)', 'i'),
    // ask/tell/have Sara (to)
    new RegExp('(^|[^' + LET + '])(?:ask|tell)\\s+(?!me\\b|him\\b|her\\b|them\\b|you\\b|it\\b)([a-z]+|[\\u0600-\\u06FF]+)(?:\\s+to)?(?=$|[^' + LET + '])', 'i'),
    new RegExp('(^|[^' + LET + '])(?:delegate(?:\\s+it)?|hand(?:\\s+it)?\\s+(?:off|over))\\s+to\\s+([^\\s,]+)', 'i')
  ];

  /* ---------- repetition ---------- */
  var REPEAT = [
    [W('هر روز|همه ?روزه|روزانه|every day|everyday|daily|each day'), 'daily'],
    [W('هر هفته|هفتگی|every week|weekly|each week'), 'weekly'],
    [W('هر ماه|ماهانه|every month|monthly|each month'), 'monthly']
  ];

  /* ---------- dates ---------- */
  // weekday name → getUTCDay index; longest first
  var WD = [
    ['یک ?شنبه|یک‌شنبه|یکشنبه|sunday', 0], ['دو ?شنبه|دوشنبه|monday', 1], ['سه ?شنبه|سه‌شنبه|tuesday', 2],
    ['چهار ?شنبه|چهارشنبه|wednesday', 3], ['پنج ?شنبه|پنج‌شنبه|پنجشنبه|thursday', 4], ['جمعه|friday', 5], ['شنبه|saturday', 6]
  ];
  var WD_ALT = WD.map(function (w) { return w[0]; }).join('|');
  var PREP = '(?:(?:تا|برای|واسه|قبل از|until|by|before|on|for|due)\\s+)?';
  function wdIndex(word) {
    for (var i = 0; i < WD.length; i++) if (new RegExp('^(?:' + WD[i][0] + ')$', 'i').test(word.replace(/\s+/g, ' '))) return WD[i][1];
    return null;
  }
  function nextWeekday(ref, wd, allowToday) {
    var d = (wd - C.weekday(ref) + 7) % 7;
    if (d === 0 && !allowToday) d = 7;
    return C.addDays(ref, d);
  }

  var MONTHS = [];
  (function () {
    var jfa = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
    var jen = ['farvardin', 'ordibehesht', 'khordad', 'tir', 'mordad', 'shahrivar', 'mehr', 'aban', 'azar', 'dey', 'bahman', 'esfand'];
    var gfa = ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'];
    var gen = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
    var gab = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    jfa.forEach(function (n, i) { MONTHS.push([n, 'j', i + 1]); });
    jen.forEach(function (n, i) { MONTHS.push([n, 'j', i + 1]); });
    gfa.forEach(function (n, i) { MONTHS.push([n, 'g', i + 1]); });
    gen.forEach(function (n, i) { MONTHS.push([n, 'g', i + 1]); });
    gab.forEach(function (n, i) { MONTHS.push([n, 'g', i + 1]); });
    MONTHS.sort(function (a, b) { return b[0].length - a[0].length; });
  })();
  var MONTH_ALT = MONTHS.map(function (m) { return m[0]; }).join('|');
  function monthInfo(name) {
    name = name.toLowerCase();
    for (var i = 0; i < MONTHS.length; i++) if (MONTHS[i][0] === name) return MONTHS[i];
    return null;
  }
  function specificDate(day, mi, ref) {
    var cal = mi[1], m = mi[2], iso;
    if (cal === 'j') {
      var jy = J.toJalali(ref).jy;
      if (day < 1 || day > J.monthLength(jy, m)) return null;
      iso = J.toISO(jy, m, day);
      if (iso < ref) iso = J.toISO(jy + 1, m, Math.min(day, J.monthLength(jy + 1, m)));
    } else {
      var gy = +ref.slice(0, 4);
      var pad = function (n) { return (n < 10 ? '0' : '') + n; };
      if (day < 1 || day > 31) return null;
      iso = gy + '-' + pad(m) + '-' + pad(day);
      if (iso < ref) iso = (gy + 1) + '-' + pad(m) + '-' + pad(day);
    }
    return iso;
  }

  // each rule: [regex, fn(match, ref) → iso]; the match is removed from the title
  var DATE_RULES = [
    [W(PREP + '(?:پس ?فردا|پس‌فردا|day after tomorrow)'), function (m, r) { return C.addDays(r, 2); }],
    [W(PREP + '(?:فردا(?:ست|صبح|شب|عصر)?|tomorrow)'), function (m, r) { return C.addDays(r, 1); }],
    [W(PREP + '(?:امروز(?:ه)?|امشب|today|tonight|this evening)'), function (m, r) { return r; }],
    [W(PREP + '(?:آخر هفته|آخر این هفته|end of (?:the )?week|this weekend|weekend)'), function (m, r) { var e = C.weekEnd(r); return e <= r ? C.addDays(e, 7) : e; }],
    [W(PREP + '(?:هفته(?:‌ی| ی)? ?(?:بعد|دیگه|دیگر|آینده)|next week)'), function (m, r) { return C.addDays(C.weekStart(r), 7); }],
    [W(PREP + '(?:آخر ماه|آخر این ماه|end of (?:the )?month)'), function (m, r) { return C.monthEnd(r); }],
    [W(PREP + '(?:ماه(?:‌ی| ی)? ?(?:بعد|دیگه|دیگر|آینده)|next month)'), function (m, r) { return C.addMonths(C.monthStart(r), 1); }],
    [W(PREP + '(\\d{1,2}|' + NUMW + ') ?روز (?:دیگه|دیگر|بعد)'), function (m, r) { var n = toNum(m[3]); return n ? C.addDays(r, n) : null; }],
    [W('(?:in|within) (\\d{1,2}|' + NUMW + ') days?'), function (m, r) { var n = toNum(m[3]); return n ? C.addDays(r, n) : null; }],
    [W(PREP + '(\\d{1,2}) ?(' + MONTH_ALT + ')'), function (m, r) { var mi = monthInfo(m[4]); return mi ? specificDate(+m[3], mi, r) : null; }],
    [W(PREP + '(' + MONTH_ALT + ') ?(\\d{1,2})(?:st|nd|rd|th)?'), function (m, r) { var mi = monthInfo(m[3]); return mi ? specificDate(+m[4], mi, r) : null; }],
    [W(PREP + '(?:next |این |همین )?(' + WD_ALT + ')(?: ?(?:بعد|دیگه|آینده))?'), function (m, r) {
      var wd = wdIndex(m[3]); return wd == null ? null : nextWeekday(r, wd, false);
    }]
  ];

  /* ---------- time ---------- */
  var TIME_FA = W('ساعت ?(\\d{1,2}|' + NUMW + ')(?:[:.](\\d{2}))?(?: ?و ?(نیم|ربع|\\d{1,2} ?دقیقه))?(?: ?(صبح|ظهر|بعد ?از ?ظهر|بعدازظهر|عصر|شب))?');
  var TIME_EN = W('(?:at )?(\\d{1,2}|' + NUMW + ')(?::(\\d{2}))? ?(am|pm|a\\.m\\.|p\\.m\\.|in the morning|in the evening|in the afternoon|at night)');
  var TIME_EN2 = W('at (\\d{1,2})(?::(\\d{2}))?(?! ?(?:days?|weeks?))');
  function hhmm(h, m) { return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; }
  function parseTime(text) {
    var m, h, min = 0;
    if ((m = TIME_FA.exec(text))) {
      h = toNum(m[3]); if (h == null || h > 24) return null;
      if (m[4]) min = +m[4];
      if (m[5]) min = m[5] === 'نیم' ? 30 : m[5] === 'ربع' ? 15 : parseInt(m[5], 10);
      var p = m[6] || '';
      if (/ظهر|عصر|شب/.test(p) && h < 12 && !/^ظهر$/.test(p)) h += 12;
      if (p === 'ظهر' && h < 6) h += 12;
      if (p === 'شب' && h === 24) h = 0;
      if (!p && h >= 1 && h <= 6) h += 12; // "ساعت ۵" almost always means 5 pm
      return { time: hhmm(h % 24, Math.min(min, 59)), match: m };
    }
    if ((m = TIME_EN.exec(text))) {
      h = toNum(m[3]); if (h == null || h > 12) return null;
      min = m[4] ? +m[4] : 0;
      var pm = /p|evening|afternoon|night/i.test(m[5]);
      if (pm && h < 12) h += 12;
      if (!pm && h === 12) h = 0;
      return { time: hhmm(h, min), match: m };
    }
    if ((m = TIME_EN2.exec(text))) {
      h = +m[3]; if (h > 23) return null;
      min = m[4] ? +m[4] : 0;
      if (h >= 1 && h <= 6) h += 12;
      return { time: hhmm(h, min), match: m };
    }
    return null;
  }

  /* ---------- title cleanup ---------- */
  var FILLER_START = new RegExp('^(?:(?:یادم باشه|یادم بنداز|یادت باشه|یادآوری کن|یادآوری|لطفاً|لطفا|باید|لازمه|لازم است|می‌خوام|میخوام|میخواهم|می‌خواهم|قراره|اینکه|که|و|همچنین|بعدش|بعد|' +
    'also|then|please|remind me to|remind me|don\'?t forget to|i need to|i have to|i must|i should|i want to|i\'ll|i will|need to|have to|to|and)\\s+)+', 'i');
  var FILLER_END = new RegExp('(?:\\s+(?:باید|که|و|رو|را|هم|انجام بشه|انجام بدم|بکنم|بشه|است|هست|اینه|اینو|این کار|please|and|to|it is|it\'s|this is|that is|it))+$', 'i');
  function cleanTitle(s) {
    s = s.replace(/[«»"“”]/g, '').replace(/\s*[،,]\s*(?=[،,]|$)/g, '').replace(/^[\s،,:\-–]+|[\s،,:\-–]+$/g, '');
    for (var i = 0; i < 3; i++) s = s.replace(FILLER_START, '').replace(FILLER_END, '').trim();
    s = s.replace(/\s{2,}/g, ' ').replace(/^[\s،,:\-–]+|[\s،,:\-–]+$/g, '');
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  }
  function cut(text, m) {
    var start = m.index + (m[1] ? m[1].length : 0);
    return (text.slice(0, start) + ' ' + text.slice(m.index + m[0].length)).replace(/\s{2,}/g, ' ');
  }

  /* ---------- one task ---------- */
  function parseOne(seg, ref) {
    var text = ' ' + seg + ' ', m, r = {
      title: '', important: null, urgent: null, due: null, time: null, repeat: 'none', delegate: '', guessed: false, cues: []
    };

    // repetition (before dates, so "هر شنبه" works)
    var wdRepeat = W('(?:هر|every|each) (' + WD_ALT + ')').exec(text);
    if (wdRepeat) {
      r.repeat = 'weekly'; r.due = nextWeekday(ref, wdIndex(wdRepeat[2].replace(/^(?:هر|every|each) /i, '')), true);
      r.cues.push('repeat'); text = cut(text, wdRepeat);
    }
    for (var i = 0; i < REPEAT.length && r.repeat === 'none'; i++) {
      if ((m = REPEAT[i][0].exec(text))) { r.repeat = REPEAT[i][1]; r.cues.push('repeat'); text = cut(text, m); }
    }

    // delegation
    for (i = 0; i < DELEGATE.length; i++) {
      if ((m = DELEGATE[i].exec(text))) { r.delegate = m[2].trim(); r.cues.push('delegate'); text = cut(text, m); break; }
    }

    // importance / urgency (negations first)
    if ((m = NOT_IMPORTANT.exec(text))) { r.important = false; r.cues.push('notImportant'); text = cut(text, m); }
    else if ((m = IMPORTANT.exec(text))) { r.important = true; r.cues.push('important'); text = cut(text, m); }
    if ((m = NOT_URGENT.exec(text))) { r.urgent = false; r.cues.push('notUrgent'); text = cut(text, m); }
    else if ((m = URGENT.exec(text))) { r.urgent = true; r.cues.push('urgent'); text = cut(text, m); }
    // time
    var tm = parseTime(text);
    if (tm) { r.time = tm.time; r.cues.push('time'); text = cut(text, tm.match); }
    // remove leftover connector words like "و" between cues
    text = text.replace(W('و|and|but|ولی|اما', 'gi'), '$1 ');

    // date
    if (!r.due) {
      for (i = 0; i < DATE_RULES.length; i++) {
        if ((m = DATE_RULES[i][0].exec(text))) {
          var d = DATE_RULES[i][1](m, ref);
          if (d) { r.due = d; r.cues.push('date'); text = cut(text, m); break; }
        }
      }
    }
    if (r.time && !r.due) r.due = ref;
    if (r.repeat !== 'none' && !r.due) r.due = ref;

    r.title = cleanTitle(text);

    // final classification
    if (r.delegate && r.important === null) { r.important = false; }
    if (r.delegate && r.urgent === null) { r.urgent = true; }
    if (r.important === null) {
      if (LIKELY_TRIVIAL.test(seg)) { r.important = false; r.guessed = true; }
      else if (LIKELY_IMPORTANT.test(seg)) { r.important = true; r.guessed = true; }
      else if (r.urgent === true) { r.important = true; r.guessed = true; }
    }
    if (r.important !== null && r.urgent === null) r.urgent = false; // auto-urgency from the deadline still applies
    return r;
  }

  function parse(text, ref) {
    ref = ref || C.today();
    return split(normalize(text)).map(function (seg) { return parseOne(seg, ref); })
      .filter(function (r) { return r.title.length > 0; });
  }

  root.TaskParser = { parse: parse, normalize: normalize };
})(typeof self !== 'undefined' ? self : this);
