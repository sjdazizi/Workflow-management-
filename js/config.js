/* Public VAPID key for push notifications (the private key lives only in GitHub Secrets) */
self.APP_CONFIG = {
  vapidPublicKey: 'BBo4Swpziy3rS_VKS_trL8p5F8ej1GOmF69-jSQqplr8XvJh0r3pQqy1dAow0Jv-7qZKR7SwV6UkUIGrH7rxLFE',
  // notification times shown in settings (the real schedule is in .github/workflows/notify.yml)
  schedule: { morning: '8:00', noon: '13:00', evening: '21:00' },
  // daily-reminder server for iPhone/web (Cloudflare Worker); set automatically by .github/workflows/push-server.yml
  pushServer: 'https://task-management-push.sjd-azizi.workers.dev', // PUSH_SERVER_URL
  // latest Android build (GitHub Releases)
  androidApk: 'https://github.com/sjdazizi/Workflow-management-/releases/latest/download/task-management.apk'
};
