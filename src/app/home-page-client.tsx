'use client';

import { useEffect, useState, useCallback } from 'react';
import { Contest, ContestWithCountdown, Platform } from '@/types/contest';
import { fetchAllContests, enhanceContests } from '@/lib/contest-api';
import { ContestCard } from '@/components/ContestCard';
import { FilterChips } from '@/components/FilterChips';
import { saveContests, getCachedContests } from '@/lib/storage';
import { registerAlarmInSW, cancelAlarmsInSW } from '@/lib/notifications';
import { requestNotificationPermission } from '@/lib/notifications';
import { useSettings } from '@/app/providers';
import { PLATFORM_INFO } from '@/types/contest';
import { IconRefresh, IconTrophy } from '@/components/Icons';

const ALL_PLATFORMS: Platform[] = ['codeforces', 'codechef', 'atcoder', 'leetcode'];

export function HomePageClient() {
  const { settings } = useSettings();
  const [contests, setContests] = useState<ContestWithCountdown[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>(settings.platforms);
  const [alarmsEnabled, setAlarmsEnabled] = useState<Set<string>>(new Set());
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Load cached contests first, then fetch fresh data
  useEffect(() => {
    const loadData = async () => {
      try {
        // Load cached data immediately
        const cached = await getCachedContests();
        if (cached.length > 0) {
          setContests(enhanceContests(cached));
          setLastUpdated(new Date());
        }

        // Fetch fresh data
        setLoading(true);
        const fresh = await fetchAllContests();
        if (fresh.length > 0) {
          await saveContests(fresh);
          setContests(enhanceContests(fresh));
          setLastUpdated(new Date());
        }
        setError(null);
      } catch (err) {
        setError('Failed to load contests. Showing cached data.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadData();

    // Refresh every 5 minutes
    const interval = setInterval(loadData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Load enabled alarms from storage
  useEffect(() => {
    const loadAlarms = async () => {
      // This would load from IndexedDB in a real implementation
      // For now, we'll use the alarmsEnabled state
    };
    loadAlarms();
  }, []);

  const handleTogglePlatform = useCallback((platform: Platform) => {
    setSelectedPlatforms((prev) => {
      const next = prev.includes(platform)
        ? prev.filter((p) => p !== platform)
        : [...prev, platform];
      return next;
    });
  }, []);

  const handleToggleAlarm = useCallback((contestId: string, enabled: boolean) => {
    setAlarmsEnabled((prev) => {
      const next = new Set(prev);
      if (enabled) {
        next.add(contestId);
      } else {
        next.delete(contestId);
      }
      return next;
    });
  }, []);

  // Filter contests based on selected platforms
  const filteredContests = contests.filter((contest) => {
    if (selectedPlatforms.length === 0 || selectedPlatforms.length === ALL_PLATFORMS.length) {
      return true;
    }
    return selectedPlatforms.includes(contest.platform);
  });

  // Sort: live first, then upcoming by start time
  const sortedContests = [...filteredContests].sort((a, b) => {
    if (a.isLive && !b.isLive) return -1;
    if (!a.isLive && b.isLive) return 1;
    return a.startTime - b.startTime;
  });

  const upcomingContests = sortedContests.filter((c) => c.isUpcoming);
  const liveContests = sortedContests.filter((c) => c.isLive);

  return (
    <div className="container-main">
      <header className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">CP Sentinel</h1>
            <p className="text-zinc-500 dark:text-zinc-400 text-sm">
              Competitive Programming Contest Notifier & Tracker
            </p>
          </div>
          <div className="flex items-center gap-2">
            {lastUpdated && (
              <span className="text-xs text-zinc-400 dark:text-zinc-500">
                Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
            <button
              onClick={() => window.location.reload()}
              className="btn-ghost text-xs flex items-center gap-1"
            >
              <IconRefresh className="w-3 h-3" />
              Refresh
            </button>
          </div>
        </div>
        <FilterChips
          selectedPlatforms={selectedPlatforms}
          onTogglePlatform={handleTogglePlatform}
          allPlatforms={ALL_PLATFORMS}
        />
      </header>

      {error && (
        <div className="mb-6 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg text-amber-800 dark:text-amber-300 text-sm">
          {error}
        </div>
      )}

      {loading && contests.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent"></div>
          <p className="mt-4 text-zinc-500 dark:text-zinc-400">Loading contests...</p>
        </div>
      ) : (
        <>
          {liveContests.length > 0 && (
            <section className="mb-8">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                Live Now ({liveContests.length})
              </h2>
              <div className="space-y-3">
                {liveContests.map((contest) => (
                  <ContestCard
                    key={contest.id}
                    contest={contest}
                    onToggleAlarm={handleToggleAlarm}
                    alarmsEnabled={alarmsEnabled}
                  />
                ))}
              </div>
            </section>
          )}

          {upcomingContests.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
                Upcoming Contests ({upcomingContests.length})
              </h2>
              <div className="space-y-3">
                {upcomingContests.map((contest) => (
                  <ContestCard
                    key={contest.id}
                    contest={contest}
                    onToggleAlarm={handleToggleAlarm}
                    alarmsEnabled={alarmsEnabled}
                  />
                ))}
              </div>
            </section>
          )}

          {filteredContests.length === 0 && !loading && (
            <div className="text-center py-12">
              <IconTrophy className="mx-auto h-12 w-12 text-zinc-300 dark:text-zinc-700" />
              <h3 className="mt-4 text-lg font-medium text-zinc-900 dark:text-zinc-100">No contests found</h3>
              <p className="mt-1 text-zinc-500 dark:text-zinc-400">
                Try selecting different platforms or check back later.
              </p>
            </div>
          )}
        </>
      )}

      <footer className="mt-12 pt-6 border-t border-zinc-200 dark:border-zinc-800 text-center text-xs text-zinc-400 dark:text-zinc-500">
        <p>Data from Codeforces API, Kontests API, and public contest calendars</p>
        <p className="mt-1">
          <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline">
            Open Source
          </a>
          {' | '}
          <a href="/tracker" className="text-indigo-600 dark:text-indigo-400 hover:underline">
            Tracker
          </a>
        </p>
      </footer>
    </div>
  );
}