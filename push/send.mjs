// ارسال اعلان Push به گوشی(ها). متن اعلان روی خود گوشی از روی کارها ساخته می‌شود؛
// اینجا فقط نوع اعلان (صبح/ظهر/شب) فرستاده می‌شود و هیچ داده‌ای از کارها روی سرور نیست.
import webpush from 'web-push';

const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, PUSH_SUBSCRIPTION, KIND = 'morning' } = process.env;

if (!VAPID_PRIVATE_KEY || !PUSH_SUBSCRIPTION) {
  console.log('VAPID_PRIVATE_KEY یا PUSH_SUBSCRIPTION تنظیم نشده؛ اعلانی ارسال نشد.');
  process.exit(0);
}

webpush.setVapidDetails('mailto:olaviat-app@users.noreply.github.com', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

// می‌تواند یک اشتراک یا آرایه‌ای از اشتراک‌ها (چند گوشی) باشد
let subs = JSON.parse(PUSH_SUBSCRIPTION);
if (!Array.isArray(subs)) subs = [subs];

let failed = 0;
for (const sub of subs) {
  try {
    const res = await webpush.sendNotification(sub, JSON.stringify({ kind: KIND }), { TTL: 6 * 3600, urgency: 'high' });
    console.log(`ارسال شد (${KIND}):`, res.statusCode);
  } catch (err) {
    failed++;
    console.error('خطا در ارسال:', err.statusCode, err.body || err.message);
    if (err.statusCode === 404 || err.statusCode === 410) {
      console.error('این اشتراک منقضی شده. در اپ دوباره اعلان‌ها را فعال کن و کد جدید را در PUSH_SUBSCRIPTION بگذار.');
    }
  }
}
process.exit(failed === subs.length ? 1 : 0);
