/* Translations / ترجمه‌ها — fa & en */
(function (root) {
  'use strict';
  var D = {
    fa: {
      appName: 'اولویت',
      // Android app
      nativeNotifIntro: 'یادآورها مستقیم روی همین گوشی زمان‌بندی می‌شن (بدون اینترنت و سرور): خلاصه‌ی صبح، ظهر و شب، و یادآور سر ساعت برای هر کاری که ساعت داره.',
      nativeEnable: '🔔 اجازه‌ی اعلان بده', exactDenied: 'برای اینکه یادآورها دقیقاً سر ساعت بیان، اجازه‌ی «آلارم و یادآور» رو بده.', exactOpen: 'باز کردن تنظیمات',
      dailySummaries: 'خلاصه‌های روزانه', taskReminders: 'یادآور سر ساعت کارها', tMorning: 'صبح', tNoon: 'ظهر', tEvening: 'شب',
      testSent: 'اعلان آزمایشی تا چند ثانیه‌ی دیگه میاد', apkTitle: 'اپ اندروید', apkDownload: 'دانلود و نصب اپ اندروید (APK)',
      apkSub: 'یادآور سر ساعت دقیق و تشخیص گفتار خود گوشی',
      qaTitle: 'افزودن کار', qaPh: 'بگو یا بنویس… مثلاً: «فردا ساعت ۵ عصر برم دکتر، خیلی مهمه. بعدش به علی بگو گزارش رو بفرسته»',
      qaSpeak: 'بزن و صحبت کن', qaListening: 'دارم گوش می‌دم… برای توقف بزن', qaAnalyze: 'تحلیل و دسته‌بندی', qaSpeechLang: 'زبان گفتار',
      qaNoSpeech: 'تشخیص گفتار در این مرورگر در دسترس نیست. از دکمه‌ی میکروفون کیبورد گوشی استفاده کن؛ متن رو اینجا می‌نویسه و اپ خودش دسته‌بندی می‌کنه.',
      qaTips: 'می‌تونی چند کار رو پشت هم بگی. کلمه‌هایی مثل «فوری»، «مهم»، «مهم نیست»، «عجله‌ای نیست»، «فردا ساعت ۵»، «هر روز»، «آخر هفته» یا «به علی بگو» رو تشخیص می‌دم.',
      qaFound: '{n} کار پیدا شد — قبل از افزودن می‌تونی دسته‌ها رو عوض کنی', qaGuessed: 'حدس', qaAddAll: 'افزودن همه ({n})', qaFullForm: 'فرم کامل',
      qaEmpty: 'کاری پیدا نشد؛ یه کم بیشتر توضیح بده.', qaAddedN: '{n} کار اضافه شد ✓', qaUnsortedHint: 'دسته رو انتخاب کن یا بعداً موقع برنامه‌ریزی دسته‌بندی کن',
      qaPrivacy: 'تبدیل صدا به متن توسط سرویس مرورگر (مثلاً گوگل) انجام می‌شه؛ تحلیل و دسته‌بندی کاملاً روی گوشی خودته.',
      micDenied: 'اجازه‌ی میکروفون داده نشد. روی آیفون: Settings ← Apps ← Safari ← Microphone رو روی Ask یا Allow بذار، اپ رو کامل ببند و دوباره باز کن و وقتی اجازه خواست Allow رو بزن.',
      micNoResultFa: 'متنی از صدات دریافت نشد. تشخیص گفتارِ این گوشی احتمالاً فارسی رو پشتیبانی نمی‌کنه. با دکمه‌ی پایین از میکروفونِ کیبورد استفاده کن، یا زبان گفتار رو English کن.',
      micNoResult: 'متنی از صدات دریافت نشد. دوباره امتحان کن، یا با دکمه‌ی پایین از میکروفونِ کیبورد استفاده کن.',
      micAborted: 'آیفون تشخیص گفتار رو داخل این اپ متوقف کرد. ساده‌ترین راه: دکمه‌ی پایین رو بزن و با میکروفونِ خود کیبورد حرف بزن؛ متن رو خودم دسته‌بندی می‌کنم.',
      qaKbd: 'حرف زدن با میکروفون کیبورد', qaKbdHint: 'دکمه‌ی 🎤 پایین کیبورد رو بزن و حرف بزن، بعد «تحلیل و دسته‌بندی»',
      micService: 'تشخیص گفتارِ گوشی برای این زبان در دسترس نیست. روی آیفون: Settings ← General ← Keyboard ← Enable Dictation رو روشن کن و زبان گفتار رو انگلیسی امتحان کن. اگه فارسی جواب نداد، روی کادر بالا بزن و از دکمه‌ی میکروفونِ کیبورد استفاده کن.',
      micNetwork: 'تبدیل صدا به متن به اینترنت نیاز داره.', micNoSpeech: 'صدایی شنیده نشد. دوباره امتحان کن.',
      micLang: 'این زبان برای تشخیص گفتار روی این دستگاه پشتیبانی نمی‌شه. از میکروفون کیبورد استفاده کن یا زبان گفتار رو عوض کن.',
      // tabs
      tabToday: 'امروز', tabMatrix: 'ماتریس', tabPlan: 'برنامه', tabMore: 'گزارش و تنظیمات', newTask: 'کار جدید',
      // dates
      today: 'امروز', tomorrow: 'فردا', dayAfter: 'پس‌فردا', yesterday: 'دیروز', daysAgo: '{n} روز پیش',
      // quadrants
      q1Name: 'فوری و مهم', q1Verb: 'انجام بده', q1Hint: 'همین امروز سراغش برو',
      q2Name: 'مهم، غیرفوری', q2Verb: 'برنامه‌ریزی کن', q2Hint: 'براش زمان مشخص بذار',
      q3Name: 'فوری، غیرمهم', q3Verb: 'واگذار کن', q3Hint: 'به کس دیگه بسپارش یا سریع تمومش کن',
      q4Name: 'نه فوری، نه مهم', q4Verb: 'حذف کن', q4Hint: 'لازمه اصلاً انجامش بدی؟',
      q0Name: 'دسته‌بندی‌نشده',
      q1Desc: 'بحران‌ها و ددلاین‌ها. اول از همه انجامشون بده.',
      q2Desc: 'رشد، سلامتی، برنامه‌ریزی، رابطه‌ها. براشون زمان مشخص بذار؛ مهم‌ترین خونه‌ی ماتریسه.',
      q3Desc: 'وقفه‌ها، بیشتر پیام‌ها و تماس‌ها. اگه می‌تونی واگذار کن یا سریع و محدود انجامشون بده.',
      q4Desc: 'اتلاف وقت. حذفشون کن یا به حداقل برسون.',
      repNone: 'یک‌بار', repDaily: 'روزانه', repWeekly: 'هفتگی', repMonthly: 'ماهانه',
      // task meta
      lateYesterday: 'از دیروز عقب افتاده', lateDays: '{n} روز عقب افتاده', forToday: 'برای امروز',
      atTime: 'ساعت {t}', delegatedTo: 'سپرده به {x}', deadlineNear: 'ددلاین نزدیکه', postponedN: '{n} بار عقب افتاده',
      options: 'گزینه‌ها', markDone: 'انجام شد', markUndone: 'برگرداندن', addToday: '+ امروز',
      // today
      goodNight: 'شب بخیر', goodMorning: 'صبح بخیر', goodDay: 'روز بخیر', goodEvening: 'عصر بخیر',
      welcomeTitle: 'خوش اومدی 👋',
      welcomeText: 'هر کار رو با دو سؤال دسته‌بندی کن: <b>مهمه؟</b> (به هدف‌هات کمک می‌کنه) و <b>فوریه؟</b> (همین الان وقتشه). اپ بهت می‌گه از کجا شروع کنی، هر روز یادآوری می‌کنه و کارهای عقب‌افتاده رو نشونت می‌ده.',
      addFirst: 'اولین کارم رو اضافه کن', samples: 'چند کار نمونه',
      language: 'زبان', calendar: 'تقویم', calJalali: 'شمسی', calGregorian: 'میلادی',
      planCta: 'برنامه‌ریزی امروز — ۲ دقیقه', planWhyInbox: '{n} کار دسته‌بندی‌نشده', planWhyLate: '{n} کار عقب‌افتاده',
      and: ' و ', planWaiting: '{x} منتظر تصمیم توئه', planPick: 'کارهای امروزت رو انتخاب کن',
      noneToday: 'هنوز کاری برای امروز انتخاب نکردی.', allDone: 'همه‌ی کارهای امروز انجام شد! 🎉',
      heavyDay: 'امروز سنگینه ({n} کار). چندتا رو به فردا بفرست یا واگذار کن.', nextStep: 'قدم بعدی: «{x}»',
      xOfY: '{a} از {b} کار امروز', unclassified: 'دسته‌بندی‌نشده', classifyNow: 'دسته‌بندی کن', overdue: 'عقب‌افتاده',
      todaysTasks: 'کارهای امروز', emptyToday: 'کاری برای امروز نمونده.<br>از پیشنهادهای پایین یکی رو انتخاب کن یا کار جدید اضافه کن.',
      suggestTitle: 'پیشنهاد: یک قدم برای کارهای مهم',
      suggestText: 'کارهای «مهم، غیرفوری» زندگیت رو جلو می‌برن ولی هیچ‌وقت فوری نمی‌شن. یکی رو برای امروز بردار.',
      doneToday: 'انجام‌شده امروز', show: 'نمایش', hide: 'بستن',
      // matrix
      matrixTitle: 'ماتریس آیزنهاور', matrixSub: 'روی هر کار بزن تا جابه‌جاش کنی',
      fAll: 'همه', fToday: 'امروز', fWeek: 'این هفته', fMonth: 'این ماه',
      inboxBanner: '<b>{n} کار دسته‌بندی‌نشده</b> داری.', classifyNowLong: 'الان دسته‌بندی کن',
      urgent: 'فوری', notUrgent: 'غیرفوری', important: 'مهم', notImportant: 'غیرمهم',
      lateShort: 'عقب‌افتاده', moreN: '+ {n} مورد دیگه', less: 'کمتر', add: '+ افزودن',
      goldenRule: '<b>قانون طلایی:</b> بیشتر وقتت رو برای خونه‌ی آبی (<b>مهم، غیرفوری</b>) بذار؛ این‌طوری کارهای کمتری فوری و بحرانی می‌شن. کارهای نارنجی رو واگذار کن و خاکستری‌ها رو با خیال راحت حذف کن.',
      // plan
      planTitle: 'برنامه', planSub: 'کارهای هفته و ماه رو ببین و بچین', weekly: 'هفتگی', monthly: 'ماهانه',
      rangeTo: '{a} تا {b}', prev: 'قبلی', next: 'بعدی',
      monthSummary: 'در این ماه <b>{a}</b> کار باز با ددلاین داری که <b>{b}</b> تاش مهمه.',
      addOnDay: '+ کار برای این روز', noTasksDay: 'برای این روز کاری ثبت نشده.', noDate: 'بدون تاریخ',
      noDateHint: 'برای کارهای مهم یه روز مشخص بذار تا واقعاً انجام بشن.',
      // more
      moreTitle: 'گزارش و تنظیمات', last7: '۷ روز گذشته', statDone: 'کار انجام‌شده', statStreak: 'روز پشت‌سرهم', statImportant: 'کارهای مهم',
      byQuad: 'انجام‌شده‌ها بر اساس دسته',
      insStuck: '«{x}» {n} بار عقب افتاده. یا کوچیک‌ترش کن (مراحلش رو بنویس)، یا واگذارش کن، یا حذفش کن.',
      insNone: 'این هفته هنوز کاری تیک نخورده. با یه کار کوچیک از لیست امروز شروع کن.',
      insUrgent: 'بیشتر وقتت صرف کارهای فوری شده. هر روز حداقل یه کار از «مهم، غیرفوری» انجام بده تا کمتر غافلگیر بشی.',
      insTrivial: 'سهم زیادی از کارهات غیرمهم بوده. سعی کن کارهای نارنجی رو واگذار کنی و خاکستری‌ها رو حذف.',
      insGood: 'عالی! تعادل خوبی بین کارهای مهم داری. ادامه بده 💪',
      notifTitle: 'یادآوری و اعلان‌ها',
      notifIntro: 'هر روز سه بار یادآوری می‌گیری: <b>صبح {m}</b> (برنامه‌ی امروز و کارهای عقب‌افتاده)، <b>ظهر {n}</b> (کارهای فوری باقی‌مونده) و <b>شب {e}</b> (مرور روز).',
      notifIosInstall: 'روی آیفون اول باید اپ رو <b>به صفحه‌ی اصلی اضافه کنی</b> (پایین‌تر توضیح داده شده) و از همون آیکون بازش کنی؛ بعد اینجا اعلان‌ها رو فعال کن.',
      notifUnsupported: 'این مرورگر از اعلان پشتیبانی نمی‌کنه. Chrome (اندروید) یا Safari (آیفون، بعد از نصب) رو امتحان کن.',
      status: 'وضعیت', stActive: 'فعال روی این گوشی', stBlocked: 'مسدود شده', stOff: 'غیرفعال',
      notifDenied: 'اجازه‌ی اعلان رد شده. از تنظیمات گوشی ← برنامه‌ها/سایت‌ها ← این اپ، اعلان‌ها رو روشن کن.',
      notifEnable: '🔔 فعال کردن اعلان‌ها', notifTest: 'ارسال اعلان آزمایشی', notifCopy: 'کپی کد اتصال',
      notifSetupTitle: 'یک‌بار برای همیشه: وصل کردن اعلان‌های زمان‌بندی‌شده',
      notifStep1: 'دکمه‌ی «کپی کد اتصال» رو بزن.',
      notifStep2: 'در GitHub برو به مخزن اپ ← <b>Settings</b> ← <b>Secrets and variables</b> ← <b>Actions</b> ← <b>New repository secret</b>.',
      notifStep3: 'در Name بنویس <code>PUSH_SUBSCRIPTION</code> و در Secret کد رو بچسبون و ذخیره کن.',
      notifStep4: '(یا کد رو برای Claude بفرست تا کمکت کنه.)',
      installTitle: 'نصب روی گوشی',
      installIos: '<li>این صفحه رو در <b>Safari</b> باز کن.</li><li>دکمه‌ی <b>Share</b> (مربع با فلش رو به بالا) رو بزن.</li><li><b>Add to Home Screen</b> رو انتخاب کن.</li><li>از این به بعد اپ رو از آیکونش روی صفحه‌ی اصلی باز کن.</li>',
      installAndroid: '<li>این صفحه رو در <b>Chrome</b> باز کن.</li><li>منوی <b>⋮</b> بالای صفحه رو بزن.</li><li><b>Install app</b> یا <b>Add to Home screen</b> رو انتخاب کن.</li>',
      settings: 'تنظیمات', yourName: 'اسمت', yourNameSub: 'برای خوشامدگویی', optional: 'اختیاری',
      weekStartsOn: 'شروع هفته', autoUrgent: 'فوری‌شدن خودکار', autoUrgentSub: 'وقتی تا ددلاین این‌قدر مونده',
      onlyDeadlineDay: 'فقط روز ددلاین', nDays: '{n} روز', dailyLimit: 'سقف کارهای روزانه', dailyLimitSub: 'بیشتر از این، هشدار می‌ده',
      nTasks: '{n} کار', theme: 'ظاهر', thAuto: 'خودکار', thLight: 'روشن', thDark: 'تیره',
      data: 'داده‌ها', backup: 'پشتیبان‌گیری', backupSub: 'ذخیره‌ی همه‌ی کارها در یک فایل', restore: 'بازگردانی از پشتیبان',
      clearOld: 'پاک کردن کارهای انجام‌شده‌ی قدیمی', clearOldSub: 'بیشتر از ۳۰ روز پیش', whatIs: 'ماتریس آیزنهاور چیه؟',
      localOnly: 'کارها فقط روی همین گوشی ذخیره می‌شن. هر چند وقت یه بار پشتیبان بگیر.',
      // editor
      editTask: 'ویرایش کار', titlePh: 'چه کاری باید انجام بشه؟', notesPh: 'توضیحات (اختیاری)',
      howUrgent: 'چقدر مهم و فوریه؟', classifyLater: 'اگه الان مطمئن نیستی، بعداً موقع برنامه‌ریزی دسته‌بندیش کن.',
      willAuto: ' · با نزدیک شدن ددلاین خودکار «فوری» می‌شه.', delegatePh: 'به کی می‌سپاریش؟ (اختیاری)',
      deadline: 'ددلاین', endOfWeek: 'آخر هفته', endOfMonth: 'آخر ماه', pickDate: 'انتخاب تاریخ',
      timeOpt: 'ساعت (اختیاری)', removeTime: 'حذف ساعت', repeat: 'تکرار', steps: 'مراحل کار', stepsHint: 'کارهای بزرگ رو خرد کن',
      addStep: 'افزودن مرحله…', remove: 'حذف', addBtn: 'افزودن', saveBtn: 'ذخیره', toCalendar: '📆 به تقویم گوشی', deleteBtn: 'حذف',
      // menu
      moveInMatrix: 'جابه‌جایی در ماتریس', doToday: 'امروز انجامش می‌دم', postpone: 'بذار برای فردا', editDetails: 'ویرایش جزئیات',
      addToCal: 'افزودن به تقویم گوشی (یادآور دقیق)', stuckHint: 'این کار {n} بار عقب افتاده. شاید بهتره خردش کنی، واگذارش کنی یا حذفش کنی.',
      // planning
      ofN: '{a} از {b}', whereGoes: 'این کار کجای ماتریس قرار می‌گیره؟', later: 'بعداً', deleteIt: 'حذفش کن',
      daysLate: '{n} روز عقب افتاده', stuckPlan: 'این کار چند بار عقب افتاده. شاید باید خردش کنی یا واگذارش کنی.', whatNow: 'تکلیف این کار چیه؟',
      illDoToday: 'امروز انجامش می‌دم', tomorrowIt: 'می‌ذارم برای فردا', wasDone: 'انجام شده بود ✓', notNeeded: 'دیگه لازم نیست',
      pickToday: 'کارهای امروز رو انتخاب کن', youHaveN: 'الان {n} کار برای امروز داری', overLimit: ' — بیشتر از سقفت! کمترش کن.',
      addImportant: '. پیشنهاد: حداقل یه کار «مهم، غیرفوری» اضافه کن.', noMoreImportant: 'کار مهم دیگه‌ای در لیست نیست.', letsGo: 'تموم شد، بزن بریم!',
      // toasts
      saveFail: 'ذخیره نشد: {x}', undo: 'برگرد', added: 'اضافه شد ✓', saved: 'ذخیره شد ✓', enterTitle: 'اول عنوان کار رو بنویس',
      nothingToClassify: 'چیزی برای دسته‌بندی نمونده ✓', classifyDone: 'دسته‌بندی تموم شد ✓', planReady: 'برنامه‌ی امروز آماده‌ست. بزن بریم! 💪',
      doneNext: 'انجام شد ✓ — دفعه‌ی بعد: {x}', done: 'انجام شد ✓', addedToday: 'به کارهای امروز اضافه شد', movedTomorrow: 'رفت برای فردا',
      movedTo: 'منتقل شد به «{x}»', deleted: 'حذف شد', samplesAdded: 'چند کار نمونه اضافه شد. هر وقت خواستی حذفشون کن.',
      notifDeniedToast: 'اجازه‌ی اعلان داده نشد', notifOn: 'اعلان‌ها فعال شد ✓', error: 'خطا: {x}', copied: 'کد کپی شد ✓',
      copyFail: 'کپی نشد؛ کد رو از کادر پایین انتخاب کن', invalidFile: 'فایل معتبر نیست', replaceConfirm: 'کارهای فعلی با {n} کارِ فایل پشتیبان جایگزین بشه؟',
      restored: 'بازگردانی شد ✓', nothingOld: 'کار قدیمی‌ای برای پاک کردن نیست', clearConfirm: '{n} کار انجام‌شده‌ی قدیمی پاک بشه؟', cleared: 'پاک شد ✓',
      loadError: 'خطا در بارگذاری: {x}',
      // guide
      guideTitle: 'ماتریس آیزنهاور',
      guideIntro: 'ایده ساده‌ست: هر کار دو ویژگی داره — <b>اهمیت</b> (به هدف‌ها و ارزش‌هات کمک می‌کنه) و <b>فوریت</b> (اگه الان انجام نشه، اتفاقی می‌افته). از ترکیبشون چهار دسته ساخته می‌شه:',
      guideTips: '<b>نکته‌های اپ:</b> وقتی ددلاین یه کار نزدیک بشه (پیش‌فرض ۲ روز)، خودش «فوری» حساب می‌شه. هر صبح با «برنامه‌ریزی امروز» کارهای عقب‌افتاده رو تعیین‌تکلیف کن و یه کار مهمِ غیرفوری به روزت اضافه کن.',
      gotIt: 'فهمیدم',
      // samples
      s1: 'تمدید بیمه‌ی ماشین', s2: '۳۰ دقیقه ورزش', s3: 'خوندن ۲۰ صفحه کتاب', s4: 'برنامه‌ریزی بودجه‌ی ماه', s5: 'یادگیری یک مهارت جدید',
      s5a: 'انتخاب دوره', s5b: 'جلسه‌ی اول', s6: 'جواب دادن به ایمیل‌های کاری', s7: 'گشت‌زدن بی‌هدف در شبکه‌های اجتماعی', s8: 'خرید هدیه‌ی تولد دوستم',
      // notifications
      nEveDone: 'امروز {n} کار انجام دادی ✅', nEveNone: 'امروز هنوز کاری تیک نخورده.', nEveLeft: '{n} کار مونده — تکلیفشون رو برای فردا روشن کن.',
      nEvePlan: 'کارهای فردا رو از الان انتخاب کن.', nEveTitle: 'مرور شب{name} 🌙',
      nNoonQ1: 'هنوز {n} کار فوری و مهم مونده.', nFirst: 'اول: «{x}»', nNoonLeft: '{n} کار برای امروز مونده.', nNext: 'بعدی: «{x}»',
      nNoonClear: 'کارهای امروز تمومه 👏', nNoonQ2: 'وقت داری؟ یه قدم برای «{x}» بردار.', nNoonTitle: 'یادآوری ظهر',
      nMornCount: '{n} کار برای امروز', nMornQ1: '{n} فوری و مهم', nMornLate: '⚠️ {n} کار عقب افتاده: «{x}»',
      nMornNone: 'برای امروز کاری انتخاب نکردی.', nSuggest: 'پیشنهاد: «{x}»', nInbox: '{n} کار هنوز دسته‌بندی نشده.', nMornTitle: 'صبح بخیر{name} ☀️'
    },

    en: {
      appName: 'Olaviat',
      nativeNotifIntro: 'Reminders are scheduled right on this phone (no internet or server needed): morning, midday and evening summaries, plus an on-time reminder for every task that has a time.',
      nativeEnable: '🔔 Allow notifications', exactDenied: 'To get reminders exactly on time, allow “Alarms & reminders” for this app.', exactOpen: 'Open settings',
      dailySummaries: 'Daily summaries', taskReminders: 'On-time task reminders', tMorning: 'Morning', tNoon: 'Midday', tEvening: 'Evening',
      testSent: 'A test notification will arrive in a few seconds', apkTitle: 'Android app', apkDownload: 'Download & install the Android app (APK)',
      apkSub: 'Exact-time reminders and the phone’s own speech recognition',
      qaTitle: 'Add tasks', qaPh: 'Say or type… e.g. “Call mom tomorrow at 6pm, it’s important. Then ask Sara to book the flights asap”',
      qaSpeak: 'Tap and speak', qaListening: 'Listening… tap to stop', qaAnalyze: 'Analyze & sort', qaSpeechLang: 'Speech language',
      qaNoSpeech: 'Speech recognition isn’t available in this browser. Use the microphone key on your phone’s keyboard instead — it types here and the app sorts it.',
      qaTips: 'You can say several tasks in a row. I recognize words like “urgent”, “important”, “not important”, “no rush”, “tomorrow at 5pm”, “every day”, “end of week” or “ask Sara to”.',
      qaFound: '{n} tasks found — you can change the quadrants before adding', qaFound_one: '1 task found — you can change the quadrant before adding',
      qaGuessed: 'guess', qaAddAll: 'Add all ({n})', qaAddAll_one: 'Add task', qaFullForm: 'Full form',
      qaEmpty: 'No tasks found — try saying a bit more.', qaAddedN: '{n} tasks added ✓', qaAddedN_one: '1 task added ✓', qaUnsortedHint: 'Pick a quadrant, or sort it later when you plan',
      qaPrivacy: 'Speech-to-text is done by your browser’s service (e.g. Google); analysis and sorting happen entirely on your phone.',
      micDenied: 'Microphone permission was denied. On iPhone: set Settings → Apps → Safari → Microphone to Ask or Allow, fully close and reopen the app, then tap Allow when asked.',
      micNoResultFa: 'No text came back. This phone’s speech recognition probably doesn’t support Persian. Use the keyboard microphone (button below), or switch the speech language to English.',
      micNoResult: 'No text came back from your speech. Try again, or use the keyboard microphone (button below).',
      micAborted: 'iPhone stopped speech recognition inside this app. Easiest fix: tap the button below and talk using the keyboard’s own microphone — I’ll sort the text for you.',
      qaKbd: 'Talk with the keyboard microphone', qaKbdHint: 'Tap 🎤 on the keyboard and speak, then “Analyze & sort”',
      micService: 'Speech recognition isn’t available for this language on this device. On iPhone: turn on Settings → General → Keyboard → Enable Dictation. If it still fails, tap the text box above and use the keyboard’s microphone key.',
      micNetwork: 'Speech-to-text needs an internet connection.', micNoSpeech: 'No speech heard. Try again.',
      micLang: 'This language isn’t supported for speech recognition on this device. Use the keyboard microphone or switch the speech language.',
      tabToday: 'Today', tabMatrix: 'Matrix', tabPlan: 'Plan', tabMore: 'Insights & Settings', newTask: 'New task',
      today: 'Today', tomorrow: 'Tomorrow', dayAfter: 'In 2 days', yesterday: 'Yesterday', daysAgo: '{n} days ago',
      q1Name: 'Urgent & important', q1Verb: 'Do', q1Hint: 'Tackle it today',
      q2Name: 'Important, not urgent', q2Verb: 'Schedule', q2Hint: 'Block a specific time for it',
      q3Name: 'Urgent, not important', q3Verb: 'Delegate', q3Hint: 'Hand it off, or finish it fast',
      q4Name: 'Neither', q4Verb: 'Delete', q4Hint: 'Do you really need to do it?',
      q0Name: 'Unsorted',
      q1Desc: 'Crises and deadlines. Do these first.',
      q2Desc: 'Growth, health, planning, relationships. Give them fixed time; this is the most valuable box.',
      q3Desc: 'Interruptions, most messages and calls. Delegate if you can, or keep them quick and limited.',
      q4Desc: 'Time wasters. Drop them or keep them to a minimum.',
      repNone: 'Once', repDaily: 'Daily', repWeekly: 'Weekly', repMonthly: 'Monthly',
      lateYesterday: 'Overdue since yesterday', lateDays: '{n} days overdue', forToday: 'For today',
      atTime: 'at {t}', delegatedTo: 'Delegated to {x}', deadlineNear: 'Deadline soon', postponedN: 'Postponed {n}×',
      options: 'Options', markDone: 'Mark done', markUndone: 'Mark not done', addToday: '+ Today',
      goodNight: 'Good night', goodMorning: 'Good morning', goodDay: 'Good afternoon', goodEvening: 'Good evening',
      welcomeTitle: 'Welcome 👋',
      welcomeText: 'Sort every task with two questions: <b>Is it important?</b> (does it move your goals forward) and <b>Is it urgent?</b> (does it need doing now). The app tells you where to start, reminds you every day and keeps overdue tasks in sight.',
      addFirst: 'Add my first task', samples: 'Add sample tasks',
      language: 'Language', calendar: 'Calendar', calJalali: 'Persian (Jalali)', calGregorian: 'Gregorian',
      planCta: 'Plan your day — 2 minutes', planWhyInbox: '{n} unsorted', planWhyLate: '{n} overdue',
      and: ' and ', planWaiting: '{x} waiting for a decision', planPick: 'Pick what you will do today',
      noneToday: 'Nothing picked for today yet.', allDone: 'Everything for today is done! 🎉',
      heavyDay: 'Heavy day ({n} tasks). Push some to tomorrow or delegate them.', nextStep: 'Next: “{x}”',
      xOfY: '{a} of {b} done today', unclassified: 'Unsorted', classifyNow: 'Sort now', overdue: 'Overdue',
      todaysTasks: "Today's tasks", emptyToday: 'Nothing left for today.<br>Pick one of the suggestions below or add a new task.',
      suggestTitle: 'Suggestion: a step on what matters',
      suggestText: '“Important, not urgent” tasks move your life forward but never feel urgent. Pull one into today.',
      doneToday: 'Done today', show: 'Show', hide: 'Hide',
      matrixTitle: 'Eisenhower Matrix', matrixSub: 'Tap a task to move it',
      fAll: 'All', fToday: 'Today', fWeek: 'This week', fMonth: 'This month',
      inboxBanner: 'You have <b>{n} unsorted</b> tasks.', classifyNowLong: 'Sort them now',
      urgent: 'Urgent', notUrgent: 'Not urgent', important: 'Important', notImportant: 'Not important',
      lateShort: 'Overdue', moreN: '+ {n} more', less: 'Less', add: '+ Add',
      goldenRule: '<b>Golden rule:</b> spend most of your time in the blue box (<b>important, not urgent</b>), so fewer things become urgent crises. Delegate the orange ones and feel free to delete the grey ones.',
      planTitle: 'Plan', planSub: 'See and arrange your week and month', weekly: 'Week', monthly: 'Month',
      rangeTo: '{a} – {b}', prev: 'Previous', next: 'Next',
      monthSummary: 'This month you have <b>{a}</b> open tasks with a deadline, <b>{b}</b> of them important.',
      addOnDay: '+ Task on this day', noTasksDay: 'No tasks on this day.', noDate: 'No date',
      noDateHint: 'Give important tasks a specific day so they actually get done.',
      moreTitle: 'Insights & Settings', last7: 'Last 7 days', statDone: 'Tasks done', statStreak: 'Day streak', statImportant: 'Important',
      byQuad: 'Completed by quadrant',
      insStuck: '“{x}” has been postponed {n} times. Break it into steps, delegate it, or delete it.',
      insNone: 'Nothing checked off this week yet. Start with a small task from today’s list.',
      insUrgent: 'Most of your time went to urgent tasks. Do at least one “important, not urgent” task every day to get ahead.',
      insTrivial: 'A large share of your tasks were not important. Try delegating the orange ones and deleting the grey ones.',
      insGood: 'Great balance on important work. Keep going 💪',
      notifTitle: 'Reminders & notifications',
      notifIntro: 'You get three reminders a day: <b>morning {m}</b> (today’s plan and overdue tasks), <b>midday {n}</b> (urgent tasks left) and <b>evening {e}</b> (daily review).',
      notifIosInstall: 'On iPhone, first <b>add the app to your Home Screen</b> (see below) and open it from that icon, then enable notifications here.',
      notifUnsupported: 'This browser does not support notifications. Try Chrome (Android) or Safari (iPhone, after installing).',
      status: 'Status', stActive: 'On for this phone', stBlocked: 'Blocked', stOff: 'Off',
      notifDenied: 'Notifications were blocked. Turn them on in your phone settings → apps/sites → this app.',
      notifEnable: '🔔 Enable notifications', notifTest: 'Send a test notification', notifCopy: 'Copy connection code',
      notifSetupTitle: 'One-time setup: connect scheduled notifications',
      notifStep1: 'Tap “Copy connection code”.',
      notifStep2: 'On GitHub open the app repository → <b>Settings</b> → <b>Secrets and variables</b> → <b>Actions</b> → <b>New repository secret</b>.',
      notifStep3: 'Name it <code>PUSH_SUBSCRIPTION</code>, paste the code as the secret, and save.',
      notifStep4: '(Or send the code to Claude for help.)',
      installTitle: 'Install on your phone',
      installIos: '<li>Open this page in <b>Safari</b>.</li><li>Tap <b>Share</b> (the square with an up arrow).</li><li>Choose <b>Add to Home Screen</b>.</li><li>From now on, open the app from its Home Screen icon.</li>',
      installAndroid: '<li>Open this page in <b>Chrome</b>.</li><li>Tap the <b>⋮</b> menu.</li><li>Choose <b>Install app</b> or <b>Add to Home screen</b>.</li>',
      settings: 'Settings', yourName: 'Your name', yourNameSub: 'Used in greetings', optional: 'Optional',
      weekStartsOn: 'Week starts on', autoUrgent: 'Auto-urgent', autoUrgentSub: 'When the deadline is this close',
      onlyDeadlineDay: 'On the deadline day', nDays: '{n} days', dailyLimit: 'Daily task limit', dailyLimitSub: 'Warns you above this',
      nTasks: '{n} tasks', theme: 'Appearance', thAuto: 'Automatic', thLight: 'Light', thDark: 'Dark',
      data: 'Data', backup: 'Back up', backupSub: 'Save all tasks to a file', restore: 'Restore from backup',
      clearOld: 'Clear old completed tasks', clearOldSub: 'Older than 30 days', whatIs: 'What is the Eisenhower Matrix?',
      localOnly: 'Tasks are stored only on this phone. Back up from time to time.',
      editTask: 'Edit task', titlePh: 'What needs to be done?', notesPh: 'Notes (optional)',
      howUrgent: 'How important and urgent is it?', classifyLater: 'Not sure yet? Sort it later when you plan your day.',
      willAuto: ' · Becomes urgent automatically as the deadline gets close.', delegatePh: 'Who will you hand it to? (optional)',
      deadline: 'Deadline', endOfWeek: 'End of week', endOfMonth: 'End of month', pickDate: 'Pick a date',
      timeOpt: 'Time (optional)', removeTime: 'Remove time', repeat: 'Repeat', steps: 'Steps', stepsHint: 'Break big tasks down',
      addStep: 'Add a step…', remove: 'Remove', addBtn: 'Add', saveBtn: 'Save', toCalendar: '📆 Add to phone calendar', deleteBtn: 'Delete',
      moveInMatrix: 'Move in the matrix', doToday: "I'll do it today", postpone: 'Move to tomorrow', editDetails: 'Edit details',
      addToCal: 'Add to phone calendar (exact-time reminder)', stuckHint: 'This task has been postponed {n} times. Consider breaking it down, delegating, or deleting it.',
      ofN: '{a} of {b}', whereGoes: 'Where does this task belong?', later: 'Later', deleteIt: 'Delete it',
      daysLate: '{n} days overdue', stuckPlan: 'This keeps getting postponed. Maybe break it down or delegate it.', whatNow: 'What should happen with this?',
      illDoToday: "I'll do it today", tomorrowIt: 'Move to tomorrow', wasDone: 'Already done ✓', notNeeded: 'Not needed anymore',
      pickToday: "Pick today's tasks", youHaveN: 'You have {n} tasks for today', overLimit: ' — over your limit! Trim it down.',
      addImportant: '. Tip: add at least one “important, not urgent” task.', noMoreImportant: 'No other important tasks in your list.', letsGo: "Done — let's go!",
      saveFail: 'Could not save: {x}', undo: 'Undo', added: 'Added ✓', saved: 'Saved ✓', enterTitle: 'Type a title first',
      nothingToClassify: 'Nothing left to sort ✓', classifyDone: 'All sorted ✓', planReady: "Today's plan is ready. Let's go! 💪",
      doneNext: 'Done ✓ — next: {x}', done: 'Done ✓', addedToday: "Added to today's tasks", movedTomorrow: 'Moved to tomorrow',
      movedTo: 'Moved to “{x}”', deleted: 'Deleted', samplesAdded: 'Sample tasks added. Delete them whenever you like.',
      notifDeniedToast: 'Notification permission not granted', notifOn: 'Notifications enabled ✓', error: 'Error: {x}', copied: 'Code copied ✓',
      copyFail: 'Could not copy; select the code in the box below', invalidFile: 'Invalid file', replaceConfirm: 'Replace your current tasks with the {n} tasks in this backup?',
      restored: 'Restored ✓', nothingOld: 'No old tasks to clear', clearConfirm: 'Delete {n} old completed tasks?', cleared: 'Cleared ✓',
      loadError: 'Failed to load: {x}',
      guideTitle: 'The Eisenhower Matrix',
      guideIntro: 'The idea is simple: every task has two qualities — <b>importance</b> (it serves your goals and values) and <b>urgency</b> (something happens if it is not done now). Together they make four boxes:',
      guideTips: '<b>App tips:</b> when a deadline gets close (2 days by default) the task counts as urgent automatically. Each morning, use “Plan your day” to deal with overdue tasks and add one important, non-urgent task to your day.',
      gotIt: 'Got it',
      s1: 'Renew car insurance', s2: '30 minutes of exercise', s3: 'Read 20 pages', s4: 'Plan the monthly budget', s5: 'Learn a new skill',
      s5a: 'Choose a course', s5b: 'First lesson', s6: 'Reply to work emails', s7: 'Mindless social media scrolling', s8: "Buy a friend's birthday gift",
      nEveDone: 'You finished {n} tasks today ✅', nEveNone: 'Nothing checked off today yet.', nEveLeft: '{n} left — decide what happens to them tomorrow.',
      nEvePlan: "Pick tomorrow's tasks now.", nEveTitle: 'Evening review{name} 🌙',
      nNoonQ1: '{n} urgent & important tasks still open.', nFirst: 'First: “{x}”', nNoonLeft: '{n} tasks left for today.', nNext: 'Next: “{x}”',
      nNoonClear: "Today's list is clear 👏", nNoonQ2: 'Got time? Take a step on “{x}”.', nNoonTitle: 'Midday check-in',
      nMornCount: '{n} tasks for today', nMornQ1: '{n} urgent & important', nMornLate: '⚠️ {n} overdue: “{x}”',
      // singular forms (used when n = 1)
      daysAgo_one: '1 day ago', lateDays_one: '1 day overdue', nDays_one: '1 day', nTasks_one: '1 task', daysLate_one: '1 day overdue',
      nMornCount_one: '1 task for today', nInbox_one: '1 task still unsorted.', nNoonLeft_one: '1 task left for today.',
      nNoonQ1_one: '1 urgent & important task still open.', nEveDone_one: 'You finished 1 task today ✅', nEveLeft_one: '1 left — decide what happens to it tomorrow.',
      youHaveN_one: 'You have 1 task for today', clearConfirm_one: 'Delete 1 old completed task?', replaceConfirm_one: 'Replace your current tasks with the 1 task in this backup?',
      heavyDay_one: 'Heavy day (1 task).', inboxBanner_one: 'You have <b>1 unsorted</b> task.',
      nMornNone: "You haven't picked anything for today.", nSuggest: 'Suggestion: “{x}”', nInbox: '{n} tasks still unsorted.', nMornTitle: 'Good morning{name} ☀️'
    }
  };

  var MONTHS = {
    jalali: {
      fa: ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'],
      en: ['Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand']
    },
    gregorian: {
      fa: ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'],
      en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    }
  };
  // index = getUTCDay() (0 = Sunday)
  var WEEKDAYS = {
    fa: ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  };
  var WEEKDAYS_SHORT = {
    fa: ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'],
    en: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
  };

  var lang = 'fa';
  var FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  function num(x) {
    var s = String(x);
    return lang === 'fa' ? s.replace(/[0-9]/g, function (d) { return FA_DIGITS[d]; }) : s;
  }
  function t(key, params) {
    if (params && params.n === 1 && lang === 'en' && D.en[key + '_one']) key = key + '_one';
    var s = (D[lang] && D[lang][key]);
    if (s == null) s = D.en[key] != null ? D.en[key] : key;
    if (params) {
      s = s.replace(/\{(\w+)\}/g, function (m, k) {
        if (params[k] == null) return m;
        return typeof params[k] === 'number' ? num(params[k]) : params[k];
      });
    }
    return s;
  }

  root.I18N = {
    t: t, num: num,
    setLang: function (l) { lang = D[l] ? l : 'en'; },
    getLang: function () { return lang; },
    detect: function () {
      var nl = (typeof navigator !== 'undefined' && navigator.language) || 'en';
      return /^fa\b|^fa-/i.test(nl) ? 'fa' : 'en';
    },
    months: function (cal) { return MONTHS[cal][lang]; },
    weekdays: function () { return WEEKDAYS[lang]; },
    weekdaysShort: function () { return WEEKDAYS_SHORT[lang]; },
    dir: function () { return lang === 'fa' ? 'rtl' : 'ltr'; }
  };
})(typeof self !== 'undefined' ? self : this);
