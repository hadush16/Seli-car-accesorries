import React from 'react';

export function SeliLogo({
  compact = false,
  darkSurface = false,
  size = 'md',
}: {
  compact?: boolean;
  darkSurface?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const imgSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-10 w-10';
  const titleSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`relative flex ${imgSize} shrink-0 items-center justify-center overflow-hidden rounded-lg`}
      >
        <img
          src="/images/seli-logo-transparent.png"
          alt="SELI Suzuki and BYD Spare Parts Official Logo"
          className="h-full w-full object-contain"
        />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span
            className={`${titleSize} font-black tracking-tight ${
              darkSurface ? 'text-white' : 'text-obsidian-950 dark:text-white'
            }`}
          >
            <span className="text-seli-blue">SE</span>
            <span className="text-seli-red">LI</span>
          </span>
          <span
            className={`text-[9px] font-bold tracking-[0.14em] uppercase mt-0.5 whitespace-nowrap ${
              darkSurface ? 'text-slate-300' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Suzuki &amp; BYD Parts
          </span>
        </div>
      )}
    </div>
  );
}
