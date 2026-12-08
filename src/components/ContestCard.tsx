'use client';

import { useEffect, useState } from 'react';
import { ContestWithCountdown } from '@/types/contest';
import { PLATFORM_INFO } from '@/types/contest';
import { format } from 'date-fns';
import { registerAlarmInSW, cancelAlarmsInSW, scheduleLocalAlarm } from '@/lib/notifications';
import { useSettings } from '@/app/providers';
import { IconCalendar, IconClock, IconTimer, IconBell } from '@/components/Icons';

interface ContestCardProps {
  contest: ContestWithCountdown;
  onToggleAlarm: (contestId: string, enabled: boolean) => void;
  alarmsEnabled: Set<string>;
}

export function ContestCard({ contest, onToggleAlarm, alarmsEnabled }: ContestCardProps) {
  const { settings } = useSettings();
  const [countdown, setCountdown] = useState(contest.countdown);
  const [isLive, setIsLive] = useState(contest.isLive);
  const [isUpcoming, setIsUpcoming] = useState(contest.isUpcoming);
  const [isEnded, setIsEnded] = useState(contest.isEnded);
  const [timeUntilStart, setTimeUntilStart] = useState(contest.timeUntilStart);
  const platformInfo = PLATFORM_INFO[contest.platform];
  const hasAlarm = alarmsEnabled.has(contest.id);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const startTimeMs = contest.startTime * 1000;
      const endTimeMs = startTimeMs + contest.duration * 1000;
      const timeLeft = startTimeMs - now;

      if (timeLeft > 0) {
        setIsUpcoming(true);
        setIsLive(false);
        setIsEnded(false);
        const hours = Math.floor(timeLeft / (1000 * 60 * 60));
        const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
        setCountdown(hours > 0 ? `starts in ${hours}h ${minutes}m` : `starts in ${minutes}m`);
        setTimeUntilStart(timeLeft);
      } else if (now < endTimeMs) {
        setIsUpcoming(false);
        setIsLive(true);
        setIsEnded(false);
        const remaining = endTimeMs - now;
        const hours = Math.floor(remaining / (1000 * 60 * 60));
        const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
        setCountdown(`ends in ${hours}h ${minutes}m`);
        setTimeUntilStart(timeLeft);
      } else {
        setIsUpcoming(false);
        setIsLive(false);
        setIsEnded(true);
        setCountdown('ended');
        setTimeUntilStart(timeLeft);
      }
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, [contest.startTime, contest.duration]);

  const handleToggleAlarm = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newEnabled = !hasAlarm;
    onToggleAlarm(contest.id, newEnabled);

    if (newEnabled) {
      registerAlarmInSW(contest, settings.primaryAlarmHours);
    } else {
      cancelAlarmsInSW(contest.id);
    }
  };

  const formatDate = (timestamp: number) => {
    return format(new Date(timestamp * 1000), 'MMM d, yyyy');
  };

  const formatTime = (timestamp: number) => {
    return format(new Date(timestamp * 1000), 'h:mm a');
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h`;
    return `${minutes}m`;
  };

  if (isEnded) {
    return null; // Don't show ended contests in the main feed
  }

  return (
    <div
      className={`card p-4 transition-all duration-200 hover:shadow-md ${
        isLive ? 'ring-2 ring-green-500/50' : ''
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-xl">
          {platformInfo.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-medium text-zinc-900 dark:text-zinc-100 truncate">{contest.name}</h3>
            <span className={`badge ${platformInfo.color} flex-shrink-0`}>
              {platformInfo.name}
            </span>
            {isLive && (
              <span className="badge bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 flex-shrink-0">
                LIVE
              </span>
            )}
          </div>
          <div className="flex items-center gap-4 text-sm text-zinc-500 dark:text-zinc-400 mb-2">
            <span className="flex items-center gap-1">
              <IconCalendar className="w-4 h-4" />
              {formatDate(contest.startTime)}
            </span>
            <span className="flex items-center gap-1">
              <IconClock className="w-4 h-4" />
              {formatTime(contest.startTime)}
            </span>
            <span className="flex items-center gap-1">
              <IconTimer className="w-4 h-4" />
              {formatDuration(contest.duration)}
            </span>
          </div>
          <div
            className={`flex items-center gap-2 text-sm font-medium ${
              isLive ? 'text-green-600 dark:text-green-400' : 'text-indigo-600 dark:text-indigo-400'
            }`}
          >
            <IconTimer className="w-4 h-4" />
            <span>{countdown}</span>
          </div>
        </div>
        <div className="flex-shrink-0">
          <button
            onClick={handleToggleAlarm}
            className={`relative p-2 rounded-lg transition-colors ${
              hasAlarm
                ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
            }`}
            aria-label={hasAlarm ? 'Disable alarm' : 'Enable alarm'}
          >
            <IconBell className="w-5 h-5" filled={hasAlarm} />
            {hasAlarm && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-indigo-600 text-white text-xs rounded-full flex items-center justify-center">
                {settings.primaryAlarmHours}h
              </span>
            )}
          </button>
        </div>
      </div>
      <a
        href={contest.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 block w-full text-center btn-secondary text-sm"
      >
        Open Contest
      </a>
    </div>
  );
}