import type { ReactNode } from 'react';
import {
  formatShortDateChip,
  getCategoryPhotography,
  getPosterTheme,
} from '../../utils/posters';

interface EventPosterProps {
  category: string;
  eventCode: string;
  dateTime: string;
  aspect?: 'card' | 'banner' | 'hero' | 'compact';
  showEventCode?: boolean;
  topRightBadge?: ReactNode;
}

export function EventPoster({
  category,
  eventCode,
  dateTime,
  aspect = 'card',
  showEventCode = true,
  topRightBadge,
}: EventPosterProps) {
  const theme = getPosterTheme(category);
  const dateChip = formatShortDateChip(dateTime);
  const photoUrl = getCategoryPhotography(category);
  const heightClass =
    aspect === 'hero'
      ? 'min-h-[245px] sm:min-h-[275px]'
      : aspect === 'banner'
        ? 'h-48'
        : aspect === 'compact'
          ? 'h-36 sm:h-44'
          : 'h-44';

  return (
    <div
      className={`relative w-full overflow-hidden bg-gradient-to-br ${theme.surfaceClass} ${heightClass}`}
    >
      <img
        src={photoUrl}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80 transition duration-700 ease-out group-hover:scale-[1.07]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-rose-500/10 via-transparent to-amber-400/10 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#121218] via-black/35 to-black/30"
      />

      <div className="relative z-10 flex h-full flex-col justify-between p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex flex-col items-center rounded-xl border border-white/15 bg-black/65 px-2.5 py-1 text-center backdrop-blur-md">
              <span className="text-[10px] font-bold tracking-wider text-rose-300">
                {dateChip.month}
              </span>
              <span className="text-sm font-extrabold leading-tight text-white">
                {dateChip.day}
              </span>
            </div>
            <span className="rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-zinc-100 backdrop-blur-md">
              {category}
            </span>
          </div>
          {topRightBadge}
        </div>

        <div className="flex items-end justify-between gap-3">
          {showEventCode ? (
            <p className="rounded-md border border-white/10 bg-black/50 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-zinc-200 backdrop-blur-sm">
              {eventCode}
            </p>
          ) : (
            <span />
          )}
          <span className="shrink-0 rounded-md border border-white/10 bg-black/50 px-2 py-0.5 text-[10px] font-medium text-zinc-200 backdrop-blur-sm">
            {theme.label}
          </span>
        </div>
      </div>
    </div>
  );
}
