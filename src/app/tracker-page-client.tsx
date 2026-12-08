'use client';

import { useEffect, useState } from 'react';
import { ParticipationRecord, Platform } from '@/types/contest';
import { getParticipationRecords, saveParticipationRecord, deleteParticipationRecord, getStatistics } from '@/lib/storage';
import { getCachedContests } from '@/lib/storage';
import { PLATFORM_INFO } from '@/types/contest';
import { format } from 'date-fns';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import {
  IconTotal,
  IconAttended,
  IconMissed,
  IconRate,
  IconTrash,
  IconTrophy,
} from '@/components/Icons';

export function TrackerPageClient() {
  const [records, setRecords] = useState<ParticipationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, attended: 0, missed: 0, rate: 0 });
  const [unconfirmedContests, setUnconfirmedContests] = useState<Array<{ contestId: string; name: string; platform: Platform; startTime: number }>>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [recordsData, statsData, cachedContests] = await Promise.all([
          getParticipationRecords(),
          getStatistics(),
          getCachedContests(),
        ]);
        setRecords(recordsData);
        setStats(statsData);

        // Find contests that have ended but aren't recorded
        const now = Date.now() / 1000;
        const recordedIds = new Set(recordsData.map((r) => r.contestId));
        const unconfirmed = cachedContests
          .filter((c) => c.startTime + c.duration / 3600 < now) // Contest ended
          .filter((c) => !recordedIds.has(c.id))
          .map((c) => ({
            contestId: c.id,
            name: c.name,
            platform: c.platform,
            startTime: c.startTime,
          }));
        setUnconfirmedContests(unconfirmed);
      } catch (error) {
        console.error('Failed to load tracker data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const handleMarkParticipation = async (contestId: string, status: 'given' | 'missed', contest: { name: string; platform: Platform; startTime: number }) => {
    const record: ParticipationRecord = {
      contestId,
      contestName: contest.name,
      platform: contest.platform,
      startTime: contest.startTime,
      status,
      recordedAt: Date.now(),
    };
    await saveParticipationRecord(record);
    setRecords((prev) => [...prev, record]);
    setUnconfirmedContests((prev) => prev.filter((c) => c.contestId !== contestId));

    // Update stats
    const newStats = { ...stats };
    if (status === 'given') {
      newStats.attended += 1;
    } else {
      newStats.missed += 1;
    }
    newStats.total += 1;
    newStats.rate = Math.round((newStats.attended / newStats.total) * 100);
    setStats(newStats);
  };

  const handleRemoveRecord = async (contestId: string) => {
    await deleteParticipationRecord(contestId);
    setRecords((prev) => prev.filter((r) => r.contestId !== contestId));

    const record = records.find((r) => r.contestId === contestId);
    if (record) {
      const newStats = { ...stats };
      if (record.status === 'given') {
        newStats.attended -= 1;
      } else {
        newStats.missed -= 1;
      }
      newStats.total -= 1;
      newStats.rate = newStats.total > 0 ? Math.round((newStats.attended / newStats.total) * 100) : 0;
      setStats(newStats);
    }
  };

  const formatDate = (timestamp: number) => {
    return format(new Date(timestamp * 1000), 'MMM d, yyyy');
  };

  const formatTime = (timestamp: number) => {
    return format(new Date(timestamp * 1000), 'h:mm a');
  };

  if (loading) {
    return (
      <div className="container-main">
        <div className="flex flex-col items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent"></div>
          <p className="mt-4 text-zinc-500 dark:text-zinc-400">Loading tracker...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container-main">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">Contest Tracker</h1>
        <p className="text-zinc-500 dark:text-zinc-400">Track your competitive programming participation</p>
      </header>

      {/* Statistics Cards */}
      <section className="mb-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <StatCard
            title="Total Contests"
            value={stats.total}
            icon={<IconTotal />}
            color="text-indigo-600 dark:text-indigo-400"
            bgColor="bg-indigo-100 dark:bg-indigo-900/30"
          />
          <StatCard
            title="Attended"
            value={stats.attended}
            icon={<IconAttended />}
            color="text-green-600 dark:text-green-400"
            bgColor="bg-green-100 dark:bg-green-900/30"
          />
          <StatCard
            title="Missed"
            value={stats.missed}
            icon={<IconMissed />}
            color="text-red-600 dark:text-red-400"
            bgColor="bg-red-100 dark:bg-red-900/30"
          />
          <StatCard
            title="Attendance Rate"
            value={`${stats.rate}%`}
            icon={<IconRate />}
            color="text-amber-600 dark:text-amber-400"
            bgColor="bg-amber-100 dark:bg-amber-900/30"
          />
        </div>

        {/* Chart */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">Attendance Overview</h2>
          <div className="flex flex-col md:flex-row gap-8 items-center">
            <div className="w-full md:w-64 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Attended', value: stats.attended },
                      { name: 'Missed', value: stats.missed },
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    <Cell fill="#22c55e" />
                    <Cell fill="#ef4444" />
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={[
                  { name: 'Attended', value: stats.attended },
                  { name: 'Missed', value: stats.missed },
                ]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                  <XAxis dataKey="name" stroke="#71717a" fontSize={12} />
                  <YAxis stroke="#71717a" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#22c55e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* Unconfirmed Contests */}
      {unconfirmedContests.length > 0 && (
        <section className="mb-8">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
            <span className="w-2 h-2 bg-amber-500 rounded-full"></span>
            Pending Confirmation ({unconfirmedContests.length})
          </h2>
          <div className="space-y-3">
            {unconfirmedContests.map((contest) => (
              <div key={contest.contestId} className="card p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-medium text-zinc-900 dark:text-zinc-100">{contest.name}</h3>
                      <span className={`badge ${PLATFORM_INFO[contest.platform].color}`}>
                        {PLATFORM_INFO[contest.platform].name}
                      </span>
                    </div>
                    <div className="text-sm text-zinc-500 dark:text-zinc-400">
                      {formatDate(contest.startTime)} at {formatTime(contest.startTime)}
                    </div>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <button
                      onClick={() => handleMarkParticipation(contest.contestId, 'given', contest)}
                      className="btn-primary text-sm"
                    >
                      Given
                    </button>
                    <button
                      onClick={() => handleMarkParticipation(contest.contestId, 'missed', contest)}
                      className="btn-secondary text-sm"
                    >
                      Missed
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* History */}
      <section>
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">Participation History</h2>
        {records.length === 0 ? (
          <div className="card p-8 text-center">
            <IconTrophy className="mx-auto h-12 w-12 text-zinc-300 dark:text-zinc-700" />
            <h3 className="mt-4 text-lg font-medium text-zinc-900 dark:text-zinc-100">No participation records yet</h3>
            <p className="mt-1 text-zinc-500 dark:text-zinc-400">Contests you participate in will appear here after they end.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {[...records].sort((a, b) => b.startTime - a.startTime).map((record) => (
              <div key={record.contestId} className="card p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-medium text-zinc-900 dark:text-zinc-100">{record.contestName}</h3>
                      <span className={`badge ${PLATFORM_INFO[record.platform].color}`}>
                        {PLATFORM_INFO[record.platform].name}
                      </span>
                      <span className={`badge ${
                        record.status === 'given'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                          : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                      }`}>
                        {record.status === 'given' ? 'Given' : 'Missed'}
                      </span>
                    </div>
                    <div className="text-sm text-zinc-500 dark:text-zinc-400">
                      {formatDate(record.startTime)} at {formatTime(record.startTime)}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveRecord(record.contestId)}
                    className="btn-ghost text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex-shrink-0"
                  >
                    <IconTrash className="inline w-4 h-4 mr-1" /> Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <footer className="mt-12 pt-6 border-t border-zinc-200 dark:border-zinc-800 text-center text-xs text-zinc-400 dark:text-zinc-500">
        <a href="/" className="text-indigo-600 dark:text-indigo-400 hover:underline">← Back to Contests</a>
      </footer>
    </div>
  );
}

function StatCard({ title, value, icon, color, bgColor }: { title: string; value: string | number; icon: React.ReactNode; color: string; bgColor: string }) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">{title}</p>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-1">{value}</p>
        </div>
        <div className={`p-3 rounded-xl ${bgColor} ${color}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}