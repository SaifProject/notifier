import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { UserSettings, ParticipationRecord, Contest, DEFAULT_SETTINGS } from '@/types/contest';

interface CPSentinelDB extends DBSchema {
  settings: {
    key: string;
    value: UserSettings;
  };
  participation: {
    key: string;
    value: ParticipationRecord;
    indexes: { 'by-contest': string; 'by-platform': string; 'by-date': number };
  };
  contests: {
    key: string;
    value: Contest & { cachedAt: number };
    indexes: { 'by-platform': string; 'by-start-time': number };
  };
  alarms: {
    key: string;
    value: {
      id: string;
      contestId: string;
      scheduledTime: number;
      type: 'primary' | 'pre-start';
      triggered: boolean;
    };
    indexes: { 'by-contest': string; 'by-time': number };
  };
}

let dbPromise: Promise<IDBPDatabase<CPSentinelDB>> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<CPSentinelDB>('cp-sentinel', 1, {
      upgrade(db) {
        db.createObjectStore('settings', { keyPath: 'key' });
        const participationStore = db.createObjectStore('participation', { keyPath: 'contestId' });
        participationStore.createIndex('by-contest', 'contestId');
        participationStore.createIndex('by-platform', 'platform');
        participationStore.createIndex('by-date', 'startTime');

        const contestsStore = db.createObjectStore('contests', { keyPath: 'id' });
        contestsStore.createIndex('by-platform', 'platform');
        contestsStore.createIndex('by-start-time', 'startTime');

        const alarmsStore = db.createObjectStore('alarms', { keyPath: 'id' });
        alarmsStore.createIndex('by-contest', 'contestId');
        alarmsStore.createIndex('by-time', 'scheduledTime');
      },
    });
  }
  return dbPromise;
}

// Settings
export async function getSettings(): Promise<UserSettings> {
  const db = await getDB();
  const settings = await db.get('settings', 'user-settings');
  return settings || DEFAULT_SETTINGS;
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  const db = await getDB();
  await db.put('settings', { id: 'user-settings', ...settings } as any);
}

// Participation Records
export async function getParticipationRecords(): Promise<ParticipationRecord[]> {
  const db = await getDB();
  return db.getAllFromIndex('participation', 'by-date');
}

export async function getParticipationRecord(contestId: string): Promise<ParticipationRecord | undefined> {
  const db = await getDB();
  return db.get('participation', contestId);
}

export async function saveParticipationRecord(record: ParticipationRecord): Promise<void> {
  const db = await getDB();
  await db.put('participation', record);
}

export async function deleteParticipationRecord(contestId: string): Promise<void> {
  const db = await getDB();
  await db.delete('participation', contestId);
}

// Contests Cache
export async function getCachedContests(): Promise<Contest[]> {
  const db = await getDB();
  const cached = await db.getAllFromIndex('contests', 'by-start-time');
  return cached.map(({ cachedAt, ...contest }) => contest);
}

export async function saveContests(contests: Contest[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('contests', 'readwrite');
  const store = tx.objectStore('contests');
  const now = Date.now();
  for (const contest of contests) {
    await store.put({ ...contest, cachedAt: now });
  }
  await tx.done;
}

// Alarms
export interface AlarmRecord {
  id: string;
  contestId: string;
  scheduledTime: number;
  type: 'primary' | 'pre-start';
  triggered: boolean;
}

export async function getAlarms(): Promise<AlarmRecord[]> {
  const db = await getDB();
  return db.getAllFromIndex('alarms', 'by-time');
}

export async function getAlarmsForContest(contestId: string): Promise<AlarmRecord[]> {
  const db = await getDB();
  return db.getAllFromIndex('alarms', 'by-contest', contestId);
}

export async function saveAlarm(alarm: AlarmRecord): Promise<void> {
  const db = await getDB();
  await db.put('alarms', alarm);
}

export async function deleteAlarm(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('alarms', id);
}

export async function markAlarmTriggered(id: string): Promise<void> {
  const db = await getDB();
  const alarm = await db.get('alarms', id);
  if (alarm) {
    alarm.triggered = true;
    await db.put('alarms', alarm);
  }
}

export async function clearTriggeredAlarms(): Promise<void> {
  const db = await getDB();
  const alarms = await db.getAll('alarms');
  const tx = db.transaction('alarms', 'readwrite');
  for (const alarm of alarms) {
    if (alarm.triggered) {
      await tx.store.delete(alarm.id);
    }
  }
  await tx.done;
}

// Statistics
export async function getStatistics(): Promise<{
  total: number;
  attended: number;
  missed: number;
  rate: number;
}> {
  const records = await getParticipationRecords();
  const total = records.length;
  const attended = records.filter((r) => r.status === 'given').length;
  const missed = records.filter((r) => r.status === 'missed').length;
  const rate = total > 0 ? Math.round((attended / total) * 100) : 0;
  return { total, attended, missed, rate };
}