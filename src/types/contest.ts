export type Platform = 'codeforces' | 'codechef' | 'atcoder' | 'leetcode';

export interface Contest {
  id: string;
  name: string;
  platform: Platform;
  startTime: number; // Unix timestamp in seconds
  duration: number; // Duration in seconds
  url: string;
  phase?: string; // For Codeforces: BEFORE, CODING, PENDING_SYSTEM_TEST, SYSTEM_TEST, FINISHED
}

export interface ContestWithCountdown extends Contest {
  countdown: string;
  isUpcoming: boolean;
  isLive: boolean;
  isEnded: boolean;
  timeUntilStart: number; // milliseconds
}

export interface UserSettings {
  primaryAlarmHours: number; // 1, 2, 3, or 4 hours before contest
  theme: 'light' | 'dark' | 'system';
  notificationsEnabled: boolean;
  platforms: Platform[];
}

export interface ParticipationRecord {
  contestId: string;
  contestName: string;
  platform: Platform;
  startTime: number;
  status: 'given' | 'missed';
  recordedAt: number;
}

export interface NotificationPayload {
  title: string;
  body: string;
  icon: string;
  badge: string;
  data: {
    contestId: string;
    url: string;
    type: 'primary' | 'pre-start';
  };
  tag: string;
  requireInteraction: boolean;
}

export const DEFAULT_SETTINGS: UserSettings = {
  primaryAlarmHours: 1,
  theme: 'system',
  notificationsEnabled: true,
  platforms: ['codeforces', 'codechef', 'atcoder', 'leetcode'],
};

export const PLATFORM_INFO: Record<Platform, { name: string; color: string; icon: string }> = {
  codeforces: { name: 'Codeforces', color: 'badge-cf', icon: '🔵' },
  codechef: { name: 'CodeChef', color: 'badge-cc', icon: '🟢' },
  atcoder: { name: 'AtCoder', color: 'badge-at', icon: '🟠' },
  leetcode: { name: 'LeetCode', color: 'badge-lc', icon: '🟡' },
};

export const ALARM_OPTIONS = [
  { value: 1, label: '1 hour before' },
  { value: 2, label: '2 hours before' },
  { value: 3, label: '3 hours before' },
  { value: 4, label: '4 hours before' },
] as const;