import { Search, X } from 'lucide-react';

export function SearchInput({
  placeholder = 'Search services, URLs...',
  onSearch,
  onClear,
  value = '',
  showClear = true,
}) {
  return (
    <div className="relative flex items-center rounded-lg border border-slate-200/70 bg-white/85 backdrop-blur-md px-4 py-2.5 pl-8 transition-colors focus-within:border-slate-400/70 focus-within:bg-white/90">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onSearch(e.target.value)}
        onFocus={() => onSearch(value)}
        className="w-full bg-transparent outline none text-slate-800 py-0.5 pr-8"
      />
      {showClear && value.length > 0 && (
        <button
          type="button"
          onClick={onClear}
          className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 hover:text-slate-600"
          aria-label="Clear search"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export default SearchInput;