'use client';

import { Platform } from '@/types/contest';
import { PLATFORM_INFO } from '@/types/contest';

interface FilterChipsProps {
  selectedPlatforms: Platform[];
  onTogglePlatform: (platform: Platform) => void;
  allPlatforms: Platform[];
}

export function FilterChips({ selectedPlatforms, onTogglePlatform, allPlatforms }: FilterChipsProps) {
  const platformsWithAll: (Platform | 'all')[] = ['all', ...allPlatforms];

  return (
    <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Filter contests by platform">
      {platformsWithAll.map((platform) => {
        const isSelected =
          platform === 'all'
            ? selectedPlatforms.length === allPlatforms.length || selectedPlatforms.length === 0
            : selectedPlatforms.includes(platform);

        const label = platform === 'all' ? 'All' : PLATFORM_INFO[platform].name;
        const color = platform === 'all' ? 'bg-zinc-100 dark:bg-zinc-800' : PLATFORM_INFO[platform].color.replace('badge-', 'bg-').replace('text-', 'text-');

        return (
          <button
            key={platform}
            onClick={() => onTogglePlatform(platform as Platform)}
            className={`badge px-3 py-1.5 transition-all duration-200 font-medium ${
              isSelected
                ? `${color.replace('bg-', 'bg-').replace('text-', 'text-')} shadow-sm`
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'
            }`}
            aria-pressed={isSelected}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}