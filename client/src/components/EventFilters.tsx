import type { FormEvent } from 'react';
import type { EventSearchFilters } from '../services/eventApi';
import { TextInputField } from './TextInputField';

export type FilterFormState = Required<
  Pick<EventSearchFilters, 'q' | 'category' | 'startDate' | 'endDate' | 'minPrice' | 'maxPrice'>
>;

interface EventFiltersProps {
  filters: FilterFormState;
  onChange: (next: FilterFormState) => void;
  onSearch: () => void;
  onReset: () => void;
  isLoading: boolean;
}

export function EventFilters({
  filters,
  onChange,
  onSearch,
  onReset,
  isLoading,
}: EventFiltersProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-white/10 bg-slate-900/65 p-5 shadow-lg backdrop-blur-md"
    >
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Search &amp; Filter Events
        </span>
      </div>
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        <TextInputField
          id="filter-search"
          label="Search Events"
          type="text"
          value={filters.q}
          onChange={(value) => onChange({ ...filters, q: value })}
          placeholder="Name, venue, or category"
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

      <div className="mt-4 flex flex-wrap gap-2.5">
        <button
          type="submit"
          disabled={isLoading}
          className="rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2 text-sm font-semibold text-slate-950 shadow-md shadow-emerald-500/20 transition hover:from-emerald-300 hover:to-teal-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Apply Filters
        </button>
        <button
          type="button"
          onClick={onReset}
          disabled={isLoading}
          className="rounded-xl border border-white/15 bg-slate-800/80 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-white/30 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Reset Filters
        </button>
      </div>
    </form>
  );
}
