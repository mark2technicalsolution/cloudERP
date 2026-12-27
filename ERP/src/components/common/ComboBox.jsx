import React, { useRef, useState, useEffect, useMemo, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Search, Plus, X, Check, Loader2 } from 'lucide-react';
import useDebounce from '../../hooks/useDebounce';

export default function ComboBox({
  value,
  onChange,
  options = [],
  placeholder = 'Search...',
  label,
  onCreateClick,
  createSubtext = 'Create new',
  createTitle,
  required = false,
  onSearchChange,
  serverSideSearch = false,
  isLoading = false,
  disabled = false,
  error = false,
  inputClassName = 'w-full h-9 pl-8 pr-8 bg-white dark:bg-[#1D212C] border border-zinc-200 dark:border-[#2A2F3D] rounded-lg text-xs text-zinc-800 dark:text-[#E6E8EE] placeholder-zinc-400 dark:placeholder-[#6B7184] focus:border-zinc-400 dark:focus:border-[#4C8DFF] focus:ring-1 focus:ring-zinc-900/10 dark:focus:ring-[#4C8DFF]/20 outline-none transition-colors',
}) {
  const [isFocused, setIsFocused] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [coords, setCoords] = useState({ top: 0, bottom: 0, left: 0, width: 0, openUpward: false });
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef(null);
  const inputWrapperRef = useRef(null);
  const dropdownRef = useRef(null);
  const onSearchChangeRef = useRef(onSearchChange);

  useEffect(() => {
    onSearchChangeRef.current = onSearchChange;
  }, [onSearchChange]);

  const updatePosition = useCallback(() => {
    const el = inputWrapperRef.current || containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < 240 && rect.top > spaceBelow;
    const width = Math.max(rect.width, 220);
    const maxLeft = Math.max(8, window.innerWidth - width - 8);
    setCoords({
      top: rect.bottom + 4,
      bottom: window.innerHeight - rect.top + 4,
      left: Math.min(rect.left, maxLeft),
      width: Math.min(width, window.innerWidth - 16),
      openUpward,
    });
  }, []);

  useLayoutEffect(() => {
    if (!isFocused) return;
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isFocused, updatePosition]);

  // Initialize search term from selected value
  // Do NOT overwrite if focused, so we don't erase user's active typing when API options return
  useEffect(() => {
    if (isFocused) return;

    if (value) {
      const selectedOption = options.find((o) => String(o.value) === String(value));
      if (selectedOption) {
        setSearchTerm(selectedOption.label);
      }
    } else {
      setSearchTerm('');
    }
  }, [value, options, isFocused]);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      const inContainer = containerRef.current && containerRef.current.contains(event.target);
      const inDropdown = dropdownRef.current && dropdownRef.current.contains(event.target);
      if (!inContainer && !inDropdown) {
        setIsFocused(false);
        setActiveIndex(-1);
        // On blur, if they typed something but didn't select, reset to current value
        if (value) {
          const selectedOption = options.find((o) => String(o.value) === String(value));
          setSearchTerm(selectedOption ? selectedOption.label : '');
        } else {
          setSearchTerm('');
        }
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [value, options]);

  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  // Debounced callback for server-side / external search
  const isFirstMount = useRef(true);
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    if (isFocused && onSearchChangeRef.current) {
      onSearchChangeRef.current(debouncedSearchTerm);
    }
  }, [debouncedSearchTerm, isFocused]);

  const filteredOptions = useMemo(() => {
    if (serverSideSearch && isLoading) return options;
    if (!debouncedSearchTerm) return options;
    const term = debouncedSearchTerm.toLowerCase();
    return options.filter(
      (o) =>
        String(o.label || '').toLowerCase().includes(term) ||
        String(o.subLabel || '').toLowerCase().includes(term)
    );
  }, [options, debouncedSearchTerm, serverSideSearch, isLoading]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [debouncedSearchTerm, filteredOptions.length]);

  const handleCreate = () => {
    if (onCreateClick) {
      onCreateClick(searchTerm);
      setIsFocused(false);
      setActiveIndex(-1);
    }
  };

  const handleSelect = (optionValue) => {
    const selected = options.find((o) => String(o.value) === String(optionValue));
    onChange(optionValue, selected);
    if (selected) {
      setSearchTerm(selected.label);
    }
    setIsFocused(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (!isFocused) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsFocused(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < filteredOptions.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter') {
      if (activeIndex >= 0 && activeIndex < filteredOptions.length) {
        e.preventDefault();
        handleSelect(filteredOptions[activeIndex].value);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsFocused(false);
      setActiveIndex(-1);
      if (value) {
        const selectedOption = options.find((o) => String(o.value) === String(value));
        setSearchTerm(selectedOption ? selectedOption.label : '');
      } else {
        setSearchTerm('');
      }
    }
  };

  const showCreateOption =
    onCreateClick &&
    (!searchTerm || !options.some((o) => String(o.label || '').toLowerCase() === searchTerm.toLowerCase()));

  const resolvedInputClass = `${inputClassName} ${
    error ? '!border-rose-400 focus:!border-rose-500 focus:!ring-rose-500/20' : ''
  } ${
    disabled ? 'opacity-60 cursor-not-allowed bg-zinc-100 dark:bg-[#161922] text-zinc-500' : ''
  }`;

  return (
    <div className={`relative group ${isFocused ? 'z-50' : 'z-10'}`} ref={containerRef}>
      {label && (
        <label className="text-[10px] font-bold text-zinc-500 dark:text-[#A0A6B5] uppercase tracking-wider mb-1 block">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <div className="relative" ref={inputWrapperRef}>
        <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-[#6B7184] pointer-events-none" />
        <input
          type="text"
          placeholder={placeholder}
          value={searchTerm}
          disabled={disabled}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            if (!isFocused) setIsFocused(true);
            if (e.target.value === '') {
              onChange('');
              if (onSearchChangeRef.current) onSearchChangeRef.current('');
            }
          }}
          onFocus={() => {
            if (!disabled) setIsFocused(true);
          }}
          onKeyDown={handleKeyDown}
          className={resolvedInputClass}
          required={required && !value}
        />
        {isLoading && (
          <Loader2
            size={14}
            className={`absolute ${searchTerm && !disabled ? 'right-7' : 'right-2.5'} top-1/2 -translate-y-1/2 animate-spin text-zinc-400 pointer-events-none`}
          />
        )}
        {searchTerm && !disabled && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
              setSearchTerm('');
              if (onSearchChangeRef.current) {
                onSearchChangeRef.current('');
              }
              setIsFocused(true);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-[#6B7184] hover:text-zinc-600 dark:hover:text-[#E6E8EE] transition-colors focus:outline-none"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Autocomplete Dropdown (Portal — never clipped by overflow containers) */}
      {isFocused && !disabled && (filteredOptions.length > 0 || showCreateOption || isLoading) && createPortal(
        <div
          ref={dropdownRef}
          style={{
            position: 'fixed',
            left: `${coords.left}px`,
            width: `${coords.width}px`,
            ...(coords.openUpward
              ? { bottom: `${coords.bottom}px` }
              : { top: `${coords.top}px` }),
            zIndex: 9999,
          }}
          className="bg-white dark:bg-[#1D212C] border border-zinc-200 dark:border-[#2A2F3D] rounded-lg shadow-xl dark:shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100 max-h-56 overflow-y-auto"
        >
          <div className="py-1">
            {isLoading && filteredOptions.length === 0 && (
              <div className="py-4 flex items-center justify-center gap-2 text-xs text-zinc-500 dark:text-[#6B7184]">
                <Loader2 size={14} className="animate-spin" />
                <span>Loading...</span>
              </div>
            )}
            {!isLoading && filteredOptions.length === 0 && !showCreateOption && (
              <div className="py-6 text-center text-sm text-zinc-500 dark:text-[#6B7184]">
                No options found
              </div>
            )}
            {filteredOptions.map((option, idx) => {
              const isSelected = String(value) === String(option.value);
              const isHighlighted = activeIndex === idx;
              return (
                <button
                  key={option.value}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelect(option.value)}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
                    isSelected
                      ? 'bg-blue-50/50 dark:bg-[#4C8DFF]/15'
                      : isHighlighted
                      ? 'bg-zinc-100 dark:bg-[#222736]'
                      : 'hover:bg-zinc-50 dark:hover:bg-[#222736]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-xs truncate ${
                        isSelected
                          ? 'font-semibold text-blue-700 dark:text-[#4C8DFF]'
                          : 'text-zinc-900 dark:text-[#E6E8EE] font-medium'
                      }`}
                    >
                      {option.label}
                    </div>
                    {option.subLabel && (
                      <div className="text-[10px] text-zinc-500 dark:text-[#A0A6B5] truncate mt-0.5">
                        {option.subLabel}
                      </div>
                    )}
                  </div>
                  {isSelected && <Check size={14} className="text-blue-600 dark:text-[#4C8DFF] shrink-0" />}
                </button>
              );
            })}

            {showCreateOption && (
              <>
                {filteredOptions.length > 0 && <div className="h-px bg-zinc-100 dark:bg-[#2A2F3D] my-1"></div>}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleCreate}
                  className="w-full flex items-start gap-3 p-3 hover:bg-zinc-50 dark:hover:bg-[#222736] text-left transition-colors"
                >
                  <Plus size={16} className="text-zinc-600 dark:text-[#A0A6B5] mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-zinc-900 dark:text-[#E6E8EE] text-xs truncate">
                      {searchTerm
                        ? createTitle
                          ? createTitle(searchTerm)
                          : `Create "${searchTerm}"`
                        : createSubtext || 'Create new'}
                    </div>
                    {searchTerm && createSubtext && (
                      <div className="text-[10px] text-zinc-500 dark:text-[#A0A6B5] mt-0.5 truncate">
                        {createSubtext}
                      </div>
                    )}
                  </div>
                </button>
              </>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
