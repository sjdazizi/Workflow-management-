# Task Management

Installable web app (PWA) for daily, weekly and monthly tasks with the Eisenhower matrix — **English & Persian**, **Gregorian & Jalali calendars**.

وب‌اپ نصب‌شدنی (PWA) دوزبانه (فارسی و انگلیسی) برای مدیریت کارهای روزانه، هفتگی و ماهانه بر اساس **اهمیت** و **فوریت**.

## امکانات
- ماتریس چهارخانه (انجام بده / برنامه‌ریزی کن / واگذار کن / حذف کن) با فیلتر امروز، این هفته و این ماه
- صفحه‌ی «امروز» با درصد پیشرفت، کارهای عقب‌افتاده و پیشنهاد کارهای مهمِ غیرفوری
- برنامه‌ریزی صبحگاهی گام‌به‌گام: دسته‌بندی کارهای جدید و تعیین‌تکلیف کارهای عقب‌افتاده
- افزودن کار با صحبت یا تایپ آزاد: اپ چند کار رو از یک جمله جدا می‌کنه و تاریخ، ساعت، تکرار، واگذاری، اهمیت و فوریت رو تشخیص می‌ده (Speech-to-text + `js/parser.js`، تحلیل کاملاً روی گوشی)
- زبان فارسی یا انگلیسی و تقویم شمسی یا میلادی (قابل تغییر در تنظیمات)
- نمای هفتگی و ماهانه، با انتخاب روز شروع هفته
- کارهای تکراری (روزانه، هفتگی، ماهانه‌ی شمسی) و مراحل کار (زیرکارها)
- فوری‌شدن خودکار کارها با نزدیک شدن ددلاین
- اعلان روزانه (صبح، ظهر و شب) از طریق Web Push و GitHub Actions
- افزودن کار به تقویم گوشی برای یادآوری در ساعت دقیق
- گزارش هفتگی، پشتیبان‌گیری و بازگردانی، حالت تیره
- کار آفلاین؛ داده‌ها فقط روی گوشی ذخیره می‌شوند

## اپ اندروید (APK)

آخرین نسخه: [task-management.apk](https://github.com/sjdazizi/Workflow-management-/releases/latest/download/task-management.apk). روی گوشی اندروید دانلود و باز کنید و اجازه‌ی نصب از این منبع رو بدید.

- هر push روی `main` که اپ رو تغییر بده، از طریق `.github/workflows/android.yml` یه APK تازه می‌سازه و تو Releases منتشر می‌کنه.
- یادآورها روی خود گوشی زمان‌بندی می‌شن (بدون سرور)، و تشخیص گفتار هم مال خود گوشیه.
- امضای ثابت (اختیاری): secrets به اسم `ANDROID_KEYSTORE_BASE64`، `ANDROID_KEYSTORE_PASSWORD`، `ANDROID_KEY_ALIAS` و `ANDROID_KEY_PASSWORD`.

## اپ آیفون (با مک و Xcode)

۱. Xcode رو از App Store نصب کن و یک بار بازش کن. Node.js نسخه‌ی ۲۴ یا جدیدتر رو هم از nodejs.org نصب کن.
۲. توی Terminal:
```
git clone https://github.com/sjdazizi/Workflow-management-.git
cd Workflow-management-/android-app
npm ci
npm run ios
```
۳. توی Xcode: پروژه‌ی App ← تب Signing & Capabilities ← Team ← Apple ID خودت (Personal Team). اگه Bundle Identifier ایراد گرفت، یه چیز یکتا بذار (مثلاً `app.olaviat.tasks.yourname`).
۴. آیفون رو با کابل وصل کن، بالای Xcode آیفون رو انتخاب کن و ▶ رو بزن. روی آیفون Developer Mode رو روشن کن و از Settings ← General ← VPN & Device Management به گواهی برنامه‌نویس اعتماد کن.

با Apple ID رایگان، اپ هر ۷ روز یک بار باید دوباره از Xcode اجرا بشه (کارها پاک نمی‌شن). با اکانت Apple Developer (سالانه ۹۹ دلار) یک‌ساله‌ست و از TestFlight هم نصب می‌شه.

بعد از هر تغییر در کد: `git pull` و بعد `npm run ios`.

## سرور یادآور (نوتیفیکیشن آیفون برای همه)

`push-server/` یه Cloudflare Worker رایگانه: هر گوشی که توی اپ اعلان‌ها رو روشن کنه خودش اینجا ثبت می‌شه و هر ۱۵ دقیقه، به هر کس که ساعت یادآورش (به وقت محلی خودش) رسیده یه اعلان فرستاده می‌شه. هیچ اطلاعاتی از کارها به سرور نمی‌ره.

راه‌اندازی یک‌باره: secrets به اسم `CLOUDFLARE_API_TOKEN` (قالب «Edit Cloudflare Workers») و `CLOUDFLARE_ACCOUNT_ID` رو کنار `VAPID_PRIVATE_KEY` بذار و workflow «Reminder server (Cloudflare)» رو اجرا کن. آدرس سرور خودکار توی `js/config.js` ثبت می‌شه.

## اجرا
فایل‌ها کاملاً استاتیک‌اند و روی GitHub Pages اجرا می‌شوند (Settings ← Pages ← Branch: `main` / root).

## اعلان‌ها
`.github/workflows/notify.yml` هر روز سه بار یک Push خالی می‌فرستد. متن اعلان روی خود گوشی، از روی کارها ساخته می‌شود.
دو Secret لازم است:
- `VAPID_PRIVATE_KEY`: کلید خصوصی VAPID (جفتِ کلید عمومی در `js/config.js`)
- `PUSH_SUBSCRIPTION`: کدی که اپ بعد از فعال کردن اعلان‌ها نشان می‌دهد (برای چند گوشی، آرایه‌ی JSON)

فونت: [Vazirmatn](https://github.com/rastikerdar/vazirmatn) (مجوز OFL).
