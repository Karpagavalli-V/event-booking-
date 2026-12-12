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
      className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 shadow-sm"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={isLoading}
          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Apply Filters
        </button>
        <button
          type="button"
          onClick={onReset}
          disabled={isLoading}
          className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Reset Filters
        </button>
      </div>
    </form>
  );
}
