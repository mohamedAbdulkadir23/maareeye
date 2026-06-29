import { useEffect, useMemo, useRef, useState } from 'react';

export default function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = 'Select...',
  searchPlaceholder = 'Search...',
  className = '',
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  const selected = useMemo(
    () => options.find(option => String(option.value) === String(value)),
    [options, value],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return options;
    return options.filter(option => option.label.toLowerCase().includes(needle));
  }, [options, query]);

  useEffect(() => {
    const onPointerDown = (event) => {
      if (!wrapRef.current?.contains(event.target)) setOpen(false);
    };

    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus(), 0);
    else setQuery('');
  }, [open]);

  const pick = (nextValue) => {
    onChange(nextValue);
    setOpen(false);
  };

  return (
    <div className={`searchable-select ${open ? 'open' : ''} ${className}`} ref={wrapRef}>
      <button
        type="button"
        className="searchable-select-toggle"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(isOpen => !isOpen)}
      >
        <span className={selected ? '' : 'text-muted-2'}>{selected?.label || placeholder}</span>
        <i className={`bi ${open ? 'bi-chevron-up' : 'bi-chevron-down'}`} aria-hidden="true" />
      </button>

      {open && (
        <div className="searchable-select-menu">
          <div className="searchable-select-search">
            <i className="bi bi-search" aria-hidden="true" />
            <input
              ref={inputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setOpen(false);
                if (event.key === 'Enter' && filtered[0]) pick(filtered[0].value);
              }}
              placeholder={searchPlaceholder}
            />
          </div>

          <div className="searchable-select-options" role="listbox">
            {filtered.length ? filtered.map(option => (
              <button
                type="button"
                key={option.value || '__empty'}
                className={`searchable-select-option ${String(option.value) === String(value) ? 'selected' : ''}`}
                role="option"
                aria-selected={String(option.value) === String(value)}
                onClick={() => pick(option.value)}
              >
                <span>{option.label}</span>
                {String(option.value) === String(value) && <i className="bi bi-check2" aria-hidden="true" />}
              </button>
            )) : (
              <div className="searchable-select-empty">No matches</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
