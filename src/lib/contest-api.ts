import { Contest, Platform } from '@/types/contest';

const KONTESTS_API = 'https://kontests.net/api/v1/all';
const CODEFORCES_API = 'https://codeforces.com/api/contest.list?gym=false';

interface KontestResponse {
  name: string;
  url: string;
  start_time: string;
  end_time: string;
  duration: string;
  site: string;
  status: string;
  in_24_hours: string;
}

interface CodeforcesResponse {
  status: string;
  result: Array<{
    id: number;
    name: string;
    type: string;
    phase: string;
    frozen: boolean;
    durationSeconds: number;
    startTimeSeconds: number;
    relativeTimeSeconds: number;
  }>;
}

function parseDuration(duration: string): number {
  // Parse duration like "2:30:00" or "90" (minutes) to seconds
  if (duration.includes(':')) {
    const parts = duration.split(':').map(Number);
    if (parts.length === 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
    if (parts.length === 2) {
      return parts[0] * 3600 + parts[1] * 60;
    }
  }
  // Assume minutes if just a number
  const minutes = parseInt(duration, 10);
  return isNaN(minutes) ? 7200 : minutes * 60; // Default 2 hours
}

function normalizePlatform(site: string): Platform | null {
  const siteLower = site.toLowerCase();
  if (siteLower.includes('codeforces')) return 'codeforces';
  if (siteLower.includes('codechef')) return 'codechef';
  if (siteLower.includes('atcoder')) return 'atcoder';
  if (siteLower.includes('leet') || siteLower.includes('leetcode')) return 'leetcode';
  return null;
}

export async function fetchKontestsContests(): Promise<Contest[]> {
  try {
    const response = await fetch(KONTESTS_API, {
      next: { revalidate: 3600 }, // Cache for 1 hour
    });
    if (!response.ok) throw new Error('Failed to fetch from Kontests');
    const data: KontestResponse[] = await response.json();

    const contests: Contest[] = data
      .filter((item) => item.status === 'BEFORE' || item.status === 'CODING')
      .map((item) => {
        const platform = normalizePlatform(item.site);
        if (!platform) return null;

        const startTime = new Date(item.start_time).getTime() / 1000;
        const duration = parseDuration(item.duration);

        return {
          id: `${platform}-${item.name.replace(/\s+/g, '-').toLowerCase()}-${startTime}`,
          name: item.name,
          platform,
          startTime,
          duration,
          url: item.url,
        };
      })
      .filter((c): c is Contest => c !== null);

    return contests;
  } catch (error) {
    console.error('Error fetching Kontests:', error);
    return [];
  }
}

export async function fetchCodeforcesContests(): Promise<Contest[]> {
  try {
    const response = await fetch(CODEFORCES_API, {
      next: { revalidate: 3600 },
    });
    if (!response.ok) throw new Error('Failed to fetch from Codeforces');
    const data: CodeforcesResponse = await response.json();

    if (data.status !== 'OK') throw new Error('Codeforces API error');

    const now = Date.now() / 1000;
    const contests: Contest[] = data.result
      .filter((item) => item.phase === 'BEFORE' || item.phase === 'CODING')
      .filter((item) => item.startTimeSeconds > now - 86400) // Within last 24 hours
      .map((item) => ({
        id: `cf-${item.id}`,
        name: item.name,
        platform: 'codeforces' as Platform,
        startTime: item.startTimeSeconds,
        duration: item.durationSeconds,
        url: `https://codeforces.com/contest/${item.id}`,
        phase: item.phase,
      }));

    return contests;
  } catch (error) {
    console.error('Error fetching Codeforces:', error);
    return [];
  }
}

export async function fetchAllContests(): Promise<Contest[]> {
  const [kontests, codeforces] = await Promise.all([
    fetchKontestsContests(),
    fetchCodeforcesContests(),
  ]);

  // Merge and deduplicate by ID
  const allContests = [...kontests, ...codeforces];
  const seen = new Set<string>();
  return allContests.filter((contest) => {
    if (seen.has(contest.id)) return false;
    seen.add(contest.id);
    return true;
  });
}

export function enhanceContests(contests: Contest[]): ContestWithCountdown[] {
  const now = Date.now();
  return contests.map((contest) => {
    const startTimeMs = contest.startTime * 1000;
    const endTimeMs = startTimeMs + contest.duration * 1000;
    const timeUntilStart = startTimeMs - now;

    let countdown = '';
    let isUpcoming = false;
    let isLive = false;
    let isEnded = false;

    if (timeUntilStart > 0) {
      isUpcoming = true;
      const hours = Math.floor(timeUntilStart / (1000 * 60 * 60));
      const minutes = Math.floor((timeUntilStart % (1000 * 60 * 60)) / (1000 * 60));
      if (hours > 0) {
        countdown = `starts in ${hours}h ${minutes}m`;
      } else {
        countdown = `starts in ${minutes}m`;
      }
    } else if (now < endTimeMs) {
      isLive = true;
      const remaining = endTimeMs - now;
      const hours = Math.floor(remaining / (1000 * 60 * 60));
      const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
      countdown = `ends in ${hours}h ${minutes}m`;
    } else {
      isEnded = true;
      countdown = 'ended';
    }

    return {
      ...contest,
      countdown,
      isUpcoming,
      isLive,
      isEnded,
      timeUntilStart,
    };
  });
}

export interface ContestWithCountdown extends Contest {
  countdown: string;
  isUpcoming: boolean;
  isLive: boolean;
  isEnded: boolean;
  timeUntilStart: number;
}