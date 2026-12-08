'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { UserSettings, DEFAULT_SETTINGS, Platform } from '@/types/contest';
import { getSettings, saveSettings } from '@/lib/storage';

interface SettingsContextType {
  settings: UserSettings;
  updateSettings: (settings: Partial<UserSettings>) => Promise<void>;
  togglePlatform: (platform: Platform) => Promise<void>;
  setPrimaryAlarmHours: (hours: number) => Promise<void>;
  setTheme: (theme: UserSettings['theme']) => Promise<void>;
  setNotificationsEnabled: (enabled: boolean) => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
    // Check if we're in a browser environment
    if (typeof window !== 'undefined') {
      getSettings().then((savedSettings) => {
        setSettings(savedSettings);
        setLoaded(true);
        applyTheme(savedSettings.theme);
      }).catch(() => {
        setLoaded(true);
        applyTheme(DEFAULT_SETTINGS.theme);
      });
    } else {
      setLoaded(true);
    }
  }, []);

  const applyTheme = (theme: UserSettings['theme']) => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      if (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    }
  };

  const updateSettings = async (newSettings: Partial<UserSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    if (typeof window !== 'undefined') {
      await saveSettings(updated);
    }
    if (newSettings.theme) {
      applyTheme(newSettings.theme);
    }
  };

  const togglePlatform = async (platform: Platform) => {
    const platforms = settings.platforms.includes(platform)
      ? settings.platforms.filter((p) => p !== platform)
      : [...settings.platforms, platform];
    await updateSettings({ platforms });
  };

  const setPrimaryAlarmHours = async (hours: number) => {
    await updateSettings({ primaryAlarmHours: hours });
  };

  const setTheme = async (theme: UserSettings['theme']) => {
    await updateSettings({ theme });
  };

  const setNotificationsEnabled = async (enabled: boolean) => {
    await updateSettings({ notificationsEnabled: enabled });
  };

  // During static generation or SSR, return children without context value
  // The context will be populated once the client hydrates
  if (!isClient || !loaded) {
    return (
      <SettingsContext.Provider
        value={{
          settings: DEFAULT_SETTINGS,
          updateSettings: async () => {},
          togglePlatform: async () => {},
          setPrimaryAlarmHours: async () => {},
          setTheme: async () => {},
          setNotificationsEnabled: async () => {},
        }}
      >
        {children}
      </SettingsContext.Provider>
    );
  }

  return (
    <SettingsContext.Provider
      value={{
        settings,
        updateSettings,
        togglePlatform,
        setPrimaryAlarmHours,
        setTheme,
        setNotificationsEnabled,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}