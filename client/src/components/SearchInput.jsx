import { Search, X } from 'lucide-react';

export function SearchInput({
  placeholder = 'Search services, URLs...',
  onSearch,
  onClear,
  value = '',
  showClear = true,
}) {
  return (
    <div className="relative flex w-full min-w-[200px] items-center rounded-lg border border-slate-200/70 bg-white/85 px-3.5 py-2 shadow-soft backdrop-blur-md transition duration-200 focus-within:border-slate-300 focus-within:bg-white/95 sm:w-64">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onSearch(e.target.value)}
        aria-label="Search services by name or URL"
        className="w-full bg-transparent py-0.5 pl-6 pr-6 text-sm text-slate-800 outline-none placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden"
      />
      {showClear && value.length > 0 && (
        <button
          type="button"
          onClick={onClear}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 transition duration-200 hover:bg-slate-100/70 hover:text-slate-600"
          aria-label="Clear search"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export default SearchInput;