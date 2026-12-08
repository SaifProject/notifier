import { Contest, NotificationPayload } from '@/types/contest';

const NOTIFICATION_ICON = '/icon-192.png';
const NOTIFICATION_BADGE = '/icon-72.png';

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) {
    return 'denied';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  if (Notification.permission === 'denied') {
    return 'denied';
  }
  return Notification.requestPermission();
}

export function createNotificationPayload(
  contest: Contest,
  type: 'primary' | 'pre-start'
): NotificationPayload {
  const platformNames: Record<string, string> = {
    codeforces: 'Codeforces',
    codechef: 'CodeChef',
    atcoder: 'AtCoder',
    leetcode: 'LeetCode',
  };

  const platform = platformNames[contest.platform] || contest.platform;

  if (type === 'primary') {
    return {
      title: `⏰ ${platform} Contest Starting Soon`,
      body: `"${contest.name}" starts in a few hours. Get ready!`,
      icon: NOTIFICATION_ICON,
      badge: NOTIFICATION_BADGE,
      data: {
        contestId: contest.id,
        url: contest.url,
        type: 'primary',
      },
      tag: `primary-${contest.id}`,
      requireInteraction: true,
    };
  } else {
    return {
      title: `🚨 ${platform} Contest in 10 Minutes!`,
      body: `"${contest.name}" starts very soon. Open your IDE and log in now!`,
      icon: NOTIFICATION_ICON,
      badge: NOTIFICATION_BADGE,
      data: {
        contestId: contest.id,
        url: contest.url,
        type: 'pre-start',
      },
      tag: `pre-start-${contest.id}`,
      requireInteraction: true,
    };
  }
}

export function showNotification(payload: NotificationPayload): void {
  if (Notification.permission !== 'granted') return;

  const notification = new Notification(payload.title, {
    body: payload.body,
    icon: payload.icon,
    badge: payload.badge,
    tag: payload.tag,
    requireInteraction: payload.requireInteraction,
    data: payload.data,
  });

  notification.onclick = () => {
    window.focus();
    if (payload.data.url) {
      window.open(payload.data.url, '_blank');
    }
    notification.close();
  };
}

export function scheduleLocalAlarm(
  contest: Contest,
  primaryAlarmHours: number
): { primaryAlarmTime: number; preStartAlarmTime: number } {
  const startTimeMs = contest.startTime * 1000;
  const now = Date.now();

  // Primary alarm: X hours before contest
  const primaryAlarmTime = startTimeMs - primaryAlarmHours * 60 * 60 * 1000;

  // Pre-start alarm: 10 minutes before contest (fixed)
  const preStartAlarmTime = startTimeMs - 10 * 60 * 1000;

  return { primaryAlarmTime, preStartAlarmTime };
}

export function shouldScheduleAlarm(alarmTime: number): boolean {
  return alarmTime > Date.now();
}

// For Service Worker - schedule using setTimeout (fallback)
// In production, we'd use the Service Worker's periodic sync or push API
export function registerAlarmInSW(
  contest: Contest,
  primaryAlarmHours: number
): void {
  if (!('serviceWorker' in navigator)) return;

  navigator.serviceWorker.ready.then((registration) => {
    const { primaryAlarmTime, preStartAlarmTime } = scheduleLocalAlarm(contest, primaryAlarmHours);
    const now = Date.now();

    // Send to service worker to schedule
    registration.active?.postMessage({
      type: 'SCHEDULE_ALARMS',
      contest,
      primaryAlarmTime,
      preStartAlarmTime,
    });
  });
}

export function cancelAlarmsInSW(contestId: string): void {
  if (!('serviceWorker' in navigator)) return;

  navigator.serviceWorker.ready.then((registration) => {
    registration.active?.postMessage({
      type: 'CANCEL_ALARMS',
      contestId,
    });
  });
}