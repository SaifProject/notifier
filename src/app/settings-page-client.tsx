'use client';

import { useEffect, useState } from 'react';
import { useSettings } from '@/app/providers';
import { UserSettings, ALARM_OPTIONS, Platform, PLATFORM_INFO } from '@/types/contest';
import { requestNotificationPermission } from '@/lib/notifications';
import { IconBell, IconMenu, IconSun, IconMoon, IconMonitor, IconInfo, IconShield, IconTrophy } from '@/components/Icons';

export function SettingsPageClient() {
  const { settings, updateSettings, togglePlatform, setPrimaryAlarmHours, setTheme, setNotificationsEnabled } = useSettings();
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  const [testingNotification, setTestingNotification] = useState(false);

  useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  const handleTestNotification = async () => {
    setTestingNotification(true);
    const permission = await requestNotificationPermission();
    setNotificationPermission(permission);

    if (permission === 'granted') {
      new Notification('CP Sentinel Test', {
        body: 'Notifications are working! You\'ll receive contest reminders.',
        icon: '/icon-192.png',
        badge: '/icon-72.png',
        tag: 'test-notification',
      });
    }
    setTestingNotification(false);
  };

  const handleRequestPermission = async () => {
    const permission = await requestNotificationPermission();
    setNotificationPermission(permission);
  };

  return (
    <div className="container-main max-w-2xl">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">Settings</h1>
        <p className="text-zinc-500 dark:text-zinc-400">Customize your CP Sentinel experience</p>
      </header>

      {/* Notifications Section */}
      <section className="card p-6 mb-6">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
          <IconBell className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          Notifications
        </h2>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">Enable Notifications</p>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">Receive contest reminders and alerts</p>
            </div>
            <button
              onClick={() => setNotificationsEnabled(!settings.notificationsEnabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.notificationsEnabled ? 'bg-indigo-600' : 'bg-zinc-300 dark:bg-zinc-600'
              }`}
              role="switch"
              aria-checked={settings.notificationsEnabled}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  settings.notificationsEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {settings.notificationsEnabled && (
            <div className="pt-4 border-t border-zinc-200 dark:border-zinc-700 space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Primary Alarm Lead Time
                </label>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-3">
                  Get reminded this many hours before contest starts
                </p>
                <div className="flex flex-wrap gap-2">
                  {ALARM_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setPrimaryAlarmHours(option.value)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                        settings.primaryAlarmHours === option.value
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="font-medium text-zinc-900 dark:text-zinc-100 mb-1">Pre-Start Alarm (Fixed)</p>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  Always triggers 10 minutes before contest starts. Cannot be disabled when notifications are enabled.
                </p>
              </div>

              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-700">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">Browser Notifications</p>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                      Current status: <span className="font-medium capitalize">{notificationPermission}</span>
                    </p>
                  </div>
                  {notificationPermission === 'default' && (
                    <button onClick={handleRequestPermission} className="btn-secondary text-sm">
                      Enable
                    </button>
                  )}
                  {notificationPermission === 'denied' && (
                    <span className="text-sm text-zinc-500 dark:text-zinc-400">
                      Blocked - enable in browser settings
                    </span>
                  )}
                  {notificationPermission === 'granted' && (
                    <button
                      onClick={handleTestNotification}
                      disabled={testingNotification}
                      className="btn-secondary text-sm"
                    >
                      {testingNotification ? 'Testing...' : 'Test Notification'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Platforms Section */}
      <section className="card p-6 mb-6">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
          <IconMenu className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          Platforms
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4">
          Choose which platforms to show in the contest feed
        </p>
        <div className="grid grid-cols-2 gap-3">
          {(Object.keys(PLATFORM_INFO) as Platform[]).map((platform) => {
            const info = PLATFORM_INFO[platform];
            const isEnabled = settings.platforms.includes(platform);
            return (
              <button
                key={platform}
                onClick={() => togglePlatform(platform)}
                className={`p-4 rounded-xl border-2 transition-all text-left ${
                  isEnabled
                    ? `border-${info.color.replace('badge-', '').replace('text-', '')} bg-${info.color.replace('badge-', '').replace('text-', '')}/10`
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900'
                } hover:shadow-md`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{info.icon}</span>
                  <div>
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">{info.name}</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {isEnabled ? 'Enabled' : 'Disabled'}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-end">
                  <span
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      isEnabled
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'border-zinc-300 dark:border-zinc-600'
                    }`}
                  >
                    {isEnabled && (
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Appearance Section */}
      <section className="card p-6 mb-6">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
          <IconMonitor className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          Appearance
        </h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Theme</label>
            <div className="flex flex-wrap gap-2">
              {(['light', 'dark', 'system'] as const).map((theme) => (
                <button
                  key={theme}
                  onClick={() => setTheme(theme)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                    settings.theme === theme
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                  }`}
                >
                  {theme === 'light' && <IconSun className="w-4 h-4" />}
                  {theme === 'dark' && <IconMoon className="w-4 h-4" />}
                  {theme === 'system' && <IconMonitor className="w-4 h-4" />}
                  {theme.charAt(0).toUpperCase() + theme.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="card p-6">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
          <IconInfo className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          About
        </h2>
        <div className="space-y-3 text-sm text-zinc-600 dark:text-zinc-400">
          <p><strong className="text-zinc-900 dark:text-zinc-100">CP Sentinel</strong> v1.0.0</p>
          <p>A free, open-source competitive programming contest notifier and attendance tracker.</p>
          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-700">
            <p className="font-medium text-zinc-900 dark:text-zinc-100 mb-2">Data Sources</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Codeforces API</li>
              <li>Kontests API</li>
              <li>AtCoder / CodeChef public calendars</li>
            </ul>
          </div>
          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-700">
            <p className="font-medium text-zinc-900 dark:text-zinc-100 mb-2">Features</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Cross-platform PWA (installable on mobile/desktop)</li>
              <li>Offline-first with IndexedDB storage</li>
              <li>Local push notifications via Service Workers</li>
              <li>Two-stage alarm system (customizable + 10-min fixed)</li>
              <li>Participation tracking with statistics</li>
              <li>Light/Dark theme support</li>
            </ul>
          </div>
        </div>
      </section>

      <footer className="mt-8 pt-6 border-t border-zinc-200 dark:border-zinc-800 text-center text-xs text-zinc-400 dark:text-zinc-500">
        <a href="/" className="text-indigo-600 dark:text-indigo-400 hover:underline">← Back to Contests</a>
      </footer>
    </div>
  );
}