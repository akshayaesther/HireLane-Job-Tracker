import { SOURCES, STAGES } from '../constants/stages.js';
import { SORT_OPTIONS } from '../utils/applications.js';
import Button from './Button.jsx';

const selectClasses =
  'min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-base text-stone-900 shadow-sm focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-200';

/** Search box, stage and source filters, and the sort order for the table. */
export default function ApplicationFilters({ filters, onChange, onClear, shown, total, showSort = true }) {
  const active = filters.search || filters.stage || filters.source;

  return (
    <section aria-label="Search and filter" className="rounded-2xl border border-stone-200 bg-white p-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="col-span-2 lg:col-span-1">
          <label htmlFor="search" className="mb-1.5 block text-sm font-medium text-stone-800">Search</label>
          <input
            id="search"
            type="search"
            placeholder="Company or role"
            autoComplete="off"
            value={filters.search}
            onChange={(event) => onChange({ search: event.target.value })}
            className={selectClasses}
          />
        </div>
        <div>
          <label htmlFor="filter-stage" className="mb-1.5 block text-sm font-medium text-stone-800">Stage</label>
          <select id="filter-stage" value={filters.stage} onChange={(event) => onChange({ stage: event.target.value })} className={selectClasses}>
            <option value="">All stages</option>
            {STAGES.map((stage) => (
              <option key={stage} value={stage}>{stage}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-source" className="mb-1.5 block text-sm font-medium text-stone-800">Source</label>
          <select id="filter-source" value={filters.source} onChange={(event) => onChange({ source: event.target.value })} className={selectClasses}>
            <option value="">All sources</option>
            {SOURCES.map((source) => (
              <option key={source} value={source}>{source}</option>
            ))}
          </select>
        </div>
        <div className={`col-span-2 lg:col-span-1 ${showSort ? "" : "hidden"}`}>
          <label htmlFor="sort" className="mb-1.5 block text-sm font-medium text-stone-800">Sort by</label>
          <select id="sort" value={filters.sort} onChange={(event) => onChange({ sort: event.target.value })} className={selectClasses}>
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3 text-sm text-stone-600">
        <p aria-live="polite">
          Showing {shown} of {total} {total === 1 ? 'application' : 'applications'}
        </p>
        {active && (
          <Button variant="ghost" onClick={onClear} className="min-h-9 px-3 text-sm">
            Clear filters
          </Button>
        )}
      </div>
    </section>
  );
}
