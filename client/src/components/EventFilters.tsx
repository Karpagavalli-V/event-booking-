import type { FormEvent } from 'react';
import type { EventSearchFilters, EventSortValue } from '../services/eventApi';
import { MOTION_VARIANTS } from '../utils/motion';
import { playUiSound } from '../utils/sound';
import { TextInputField } from './TextInputField';
import { Button } from './ui/Button';
import { FilterIcon } from './ui/Icons';

export type FilterFormState = Required<
  Pick<
    EventSearchFilters,
    'q' | 'category' | 'city' | 'startDate' | 'endDate' | 'minPrice' | 'maxPrice'
  >
> & {
  sort: EventSortValue | '';
};

interface EventFiltersProps {
  filters: FilterFormState;
  availableCategories?: string[];
  onChange: (next: FilterFormState) => void;
  onSearch: () => void;
  onQuickCategorySelect?: (category: string) => void;
  onSortChange?: (sort: EventSortValue | '') => void;
  onReset: () => void;
  isLoading: boolean;
}

const DEFAULT_CATEGORY_CHIPS = [
  'Technology',
  'Music',
  'Workshops',
  'Conferences',
  'Sports',
  'Entertainment',
  'Startups',
  'Business',
  'Education',
];

export function EventFilters({
  filters,
  availableCategories = [],
  onChange,
  onSearch,
  onQuickCategorySelect,
  onSortChange,
  onReset,
  isLoading,
}: EventFiltersProps) {
  const chipCategories = Array.from(
    new Set([...availableCategories, ...DEFAULT_CATEGORY_CHIPS]),
  ).slice(0, 9);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`${MOTION_VARIANTS.fadeUp} rounded-2xl border border-white/10 bg-[#14141b] p-5 shadow-lg shadow-black/25 transition-colors duration-200 focus-within:border-white/20`}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-rose-400">
            <FilterIcon className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-white">Refine &amp; Sort Events</h3>
            <p className="text-xs text-zinc-400">
              Filter by keyword, category, city, dates, or budget—and sort results live.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {chipCategories.map((cat) => {
            const isSelected = filters.category.trim().toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat}
                type="button"
                disabled={isLoading}
                onClick={() => {
                  const nextCat = isSelected ? '' : cat;
                  if (onQuickCategorySelect) {
                    onQuickCategorySelect(nextCat);
                  } else {
                    playUiSound('select');
                    onChange({ ...filters, category: nextCat });
                  }
                }}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-all duration-200 active:scale-95 ${
                  isSelected
                    ? 'scale-[1.03] border-rose-400 bg-rose-500/20 text-rose-200 shadow-sm shadow-rose-500/20'
                    : 'border-white/10 bg-zinc-900/90 text-zinc-300 hover:border-white/25 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <TextInputField
          id="filter-search"
          label="Search Events"
          type="text"
          value={filters.q}
          onChange={(value) => onChange({ ...filters, q: value })}
          placeholder="Name, venue, city, or topic"
        />
        <TextInputField
          id="filter-category"
          label="Category Filter"
          type="text"
          value={filters.category}
          onChange={(value) => onChange({ ...filters, category: value })}
          placeholder="e.g. Technology, Music"
        />
        <TextInputField
          id="filter-city"
          label="City Filter"
          type="text"
          value={filters.city}
          onChange={(value) => onChange({ ...filters, city: value })}
          placeholder="e.g. Chennai, Bengaluru"
        />
        <div className="w-full">
          <label
            htmlFor="filter-sort"
            className="mb-1.5 block text-xs font-medium tracking-wide text-zinc-300"
          >
            Sort By
          </label>
          <select
            id="filter-sort"
            value={filters.sort || 'date_asc'}
            disabled={isLoading}
            onChange={(e) => {
              const nextSort = e.target.value as EventSortValue;
              if (onSortChange) {
                onSortChange(nextSort);
              } else {
                playUiSound('select');
                onChange({ ...filters, sort: nextSort });
              }
            }}
            className="w-full rounded-xl border border-white/10 bg-zinc-950/90 px-3.5 py-2.5 text-sm text-zinc-100 transition duration-150 focus:border-rose-400 focus:outline-none focus:ring-1 focus:ring-rose-400"
          >
            <option value="date_asc">Upcoming Date (Soonest)</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
        <TextInputField
          id="filter-start-date"
          label="Start Date"
          type="date"
          value={filters.startDate}
          onChange={(value) => onChange({ ...filters, startDate: value })}
        />
        <TextInputField
          id="filter-end-date"
          label="End Date"
          type="date"
          value={filters.endDate}
          onChange={(value) => onChange({ ...filters, endDate: value })}
        />
        <TextInputField
          id="filter-min-price"
          label="Min Price (₹)"
          type="number"
          min="0"
          value={filters.minPrice}
          onChange={(value) => onChange({ ...filters, minPrice: value })}
          placeholder="0"
        />
        <TextInputField
          id="filter-max-price"
          label="Max Price (₹)"
          type="number"
          min="0"
          value={filters.maxPrice}
          onChange={(value) => onChange({ ...filters, maxPrice: value })}
          placeholder="5000"
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5 border-t border-white/10 pt-4">
        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={onReset}
          disabled={isLoading}
        >
          Reset Filters
        </Button>
        <Button type="submit" variant="primary" size="md" magnetic disabled={isLoading}>
          Apply Filters
        </Button>
      </div>
    </form>
  );
}
