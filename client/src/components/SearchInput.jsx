import { useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';

export function SearchInput({
  placeholder = 'Search services, incidents...',
  onSearch,
  onClear,
  value = '',
  showClear = true,
  className = '',
}) {
  const inputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div
      className={`relative flex items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 transition focus-within:border-slate-300 focus-within:bg-white focus-within:ring-2 focus-within:ring-slate-900/5 ${className}`}
    >
      <Search className="pointer-events-none h-3.5 w-3.5 shrink-0 text-slate-400" />
      <input
        ref={inputRef}
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onSearch(e.target.value)}
        aria-label={placeholder}
        className="w-full min-w-[140px] bg-transparent pl-2 pr-6 text-xs text-slate-800 outline-none placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden"
      />
      {showClear && value.length > 0 ? (
        <button
          type="button"
          onClick={onClear}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
          aria-label="Clear search"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : (
        <kbd className="pointer-events-none hidden shrink-0 rounded border border-[#E2E8F0] bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-400 sm:inline-block">
          ⌘K
        </kbd>
      )}
    </div>
  );
}

export default SearchInput;
