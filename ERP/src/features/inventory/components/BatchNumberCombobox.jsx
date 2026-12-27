import React, { useState, useEffect, useRef, useMemo, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Search, Box, Tag, X, AlertTriangle } from 'lucide-react';

export default function BatchNumberCombobox({
  value = '',
  onChange,
  onSelectBatch,
  batches = [],
  products = [],
  selectedProductId = '',
  excludeBatchId = null,
  placeholder = 'e.g. BATCH-2026-A (type new or search existing)',
  disabled = false,
  error = false,
  className = '',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [coords, setCoords] = useState({ top: 0, bottom: 'auto', left: 0, width: 0, maxWidth: 'calc(100vw - 16px)' });

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  const productMap = useMemo(() => {
    const map = new Map();
    if (Array.isArray(products)) {
      products.forEach((p) => {
        if (p?.id) map.set(String(p.id), p);
      });
    }
    return map;
  }, [products]);

  const enrichedBatches = useMemo(() => {
    if (!Array.isArray(batches)) return [];
    return batches.map((b) => {
      const prod = b?.productId ? productMap.get(String(b.productId)) : null;
      return {
        ...b,
        _productName: b?.productName || prod?.productName || prod?.name || '',
        _sku: prod?.sku || prod?.productCode || '',
        _humanProductId: b?.productHumanId || prod?.productId || '',
      };
    });
  }, [batches, productMap]);

  const hasProductBatches = useMemo(() => {
    if (!selectedProductId) return false;
    return enrichedBatches.some((b) => String(b.productId) === String(selectedProductId));
  }, [enrichedBatches, selectedProductId]);

  const filteredBatches = useMemo(() => {
    const term = String(value || '').trim().toLowerCase();
    const scopeToProduct = Boolean(selectedProductId) && !showAllProducts && hasProductBatches;

    const scoped = scopeToProduct
      ? enrichedBatches.filter((b) => String(b.productId) === String(selectedProductId))
      : enrichedBatches;

    const matches = term
      ? scoped.filter((b) => {
          const num = String(b.batchNumber || '').toLowerCase();
          const name = String(b.batchName || '').toLowerCase();
          const pName = String(b._productName || '').toLowerCase();
          const sku = String(b._sku || '').toLowerCase();
          const pId = String(b._humanProductId || '').toLowerCase();
          return num.includes(term) || name.includes(term) || pName.includes(term) || sku.includes(term) || pId.includes(term);
        })
      : scoped;

    // Sort selected product's batches first when viewing all
    if (!scopeToProduct && selectedProductId) {
      return [...matches].sort((a, b) => {
        const aMatch = String(a.productId) === String(selectedProductId) ? 0 : 1;
        const bMatch = String(b.productId) === String(selectedProductId) ? 0 : 1;
        return aMatch - bMatch;
      });
    }
    return matches;
  }, [enrichedBatches, value, selectedProductId, showAllProducts, hasProductBatches]);

  const duplicateBatch = useMemo(() => {
    const term = String(value || '').trim().toLowerCase();
    if (!term) return null;
    return enrichedBatches.find((b) => {
      if (excludeBatchId && String(b.id) === String(excludeBatchId)) return false;
      const sameNumber = String(b.batchNumber || '').trim().toLowerCase() === term;
      if (!sameNumber) return false;
      if (selectedProductId) {
        return String(b.productId) === String(selectedProductId);
      }
      return true;
    }) || null;
  }, [enrichedBatches, value, selectedProductId, excludeBatchId]);

  const updatePosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < 240 && rect.top > spaceBelow;
    const width = Math.max(rect.width, 300);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));

    setCoords({
      top: openUpward ? 'auto' : rect.bottom + 4,
      bottom: openUpward ? window.innerHeight - rect.top + 4 : 'auto',
      left,
      width,
      maxWidth: 'calc(100vw - 16px)',
    });
  }, []);

  useLayoutEffect(() => {
    if (isOpen) {
      updatePosition();
    }
  }, [isOpen, updatePosition, filteredBatches.length]);

  useEffect(() => {
    if (!isOpen) return;
    const handleScrollOrResize = (e) => {
      if (dropdownRef.current && e.target && dropdownRef.current.contains(e.target)) {
        return;
      }
      updatePosition();
    };
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event) => {
      const clickedTrigger = containerRef.current && containerRef.current.contains(event.target);
      const clickedDropdown = dropdownRef.current && dropdownRef.current.contains(event.target);
      if (!clickedTrigger && !clickedDropdown) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [value, showAllProducts, selectedProductId]);

  const handleSelect = (batch) => {
    onChange(batch.batchNumber || '');
    if (onSelectBatch) {
      onSelectBatch(batch);
    }
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (!isOpen) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < filteredBatches.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter' && activeIndex >= 0 && activeIndex < filteredBatches.length) {
      e.preventDefault();
      handleSelect(filteredBatches[activeIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  const inputCls = `w-full h-9 pl-8 pr-8 rounded-md border dark:border-border-dark text-xs bg-white dark:bg-[#1D212C] text-zinc-900 dark:text-[#E6E8EE] placeholder-zinc-400 dark:placeholder-[#6B7184] transition-colors outline-none focus:ring-2 ${
    error
      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
      : 'border-zinc-200 focus:border-primary focus:ring-primary/20'
  } ${disabled ? 'bg-zinc-100 dark:bg-[#161922] text-zinc-500 cursor-not-allowed opacity-70' : ''}`;

  const statusBadgeCls = (status) => {
    const s = String(status || '').toUpperCase();
    if (s === 'ACTIVE') return 'bg-emerald-50 text-emerald-700 border-emerald-200/70';
    if (s === 'EXPIRED') return 'bg-rose-50 text-rose-700 border-rose-200/70';
    if (s === 'QUARANTINE') return 'bg-amber-50 text-amber-700 border-amber-200/70';
    return 'bg-zinc-100 text-zinc-600 border-zinc-200/70';
  };

  return (
    <div className={`relative w-full ${className}`} ref={containerRef}>
      <div className="relative">
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          name="batchNumber"
          disabled={disabled}
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => {
            if (!disabled) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          className={inputCls}
        />
        {value && !disabled && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
              setIsOpen(true);
              inputRef.current?.focus();
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-[#E6E8EE] transition-colors focus:outline-none"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {duplicateBatch && (
        <p className="text-[11px] text-amber-600 mt-1 flex items-center gap-1 font-medium">
          <AlertTriangle size={12} className="shrink-0" />
          <span>Existing batch &ldquo;{duplicateBatch.batchNumber}&rdquo; already exists for this product.</span>
        </p>
      )}

      {isOpen && !disabled && createPortal(
        <div
          ref={dropdownRef}
          data-batch-combobox-dropdown="true"
          style={{
            position: 'fixed',
            top: coords.top !== 'auto' ? `${coords.top}px` : 'auto',
            bottom: coords.bottom !== 'auto' ? `${coords.bottom}px` : 'auto',
            left: `${coords.left}px`,
            width: `${coords.width}px`,
            maxWidth: coords.maxWidth,
            zIndex: 9999,
          }}
          className="rounded-xl border border-zinc-200 dark:border-[#2A2F3D] bg-white dark:bg-[#161922] shadow-xl dark:shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-100"
        >
          {selectedProductId && (
            <div className="px-2.5 py-1.5 border-b border-zinc-100 dark:border-[#2A2F3D] bg-zinc-50/70 dark:bg-[#1D212C]/60 flex items-center justify-between gap-2 text-[10px]">
              <span className="text-zinc-500 dark:text-[#6B7184] font-medium">
                {!showAllProducts && hasProductBatches ? 'Showing batches for selected product' : 'Showing all batches'}
              </span>
              {hasProductBatches && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setShowAllProducts((prev) => !prev)}
                  className="font-semibold text-primary hover:underline"
                >
                  {showAllProducts ? 'Filter to selected product' : 'Search all batches'}
                </button>
              )}
            </div>
          )}

          <div className="max-h-[240px] overflow-y-auto overflow-x-hidden p-1">
            {filteredBatches.length === 0 ? (
              <div className="py-5 px-3 text-center text-xs text-zinc-500 dark:text-[#6B7184]">
                {value ? `No existing batch matching "${value}" — press Save to create new` : 'No existing batches found'}
              </div>
            ) : (
              filteredBatches.map((batch, index) => {
                const isSelected = String(value || '').trim().toLowerCase() === String(batch.batchNumber || '').trim().toLowerCase();
                const isHighlighted = activeIndex === index;

                return (
                  <button
                    key={batch.id || `${batch.batchNumber}-${index}`}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSelect(batch)}
                    className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                      isSelected
                        ? 'bg-primary/5 dark:bg-primary/20 font-medium text-primary dark:text-[#4C8DFF]'
                        : isHighlighted
                        ? 'bg-zinc-100 dark:bg-[#222736] text-zinc-900 dark:text-[#E6E8EE]'
                        : 'text-zinc-700 dark:text-[#A0A6B5] hover:bg-zinc-100 dark:hover:bg-[#222736] hover:text-zinc-900 dark:hover:text-[#E6E8EE]'
                    }`}
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-zinc-100 dark:bg-[#1D212C] text-zinc-500 dark:text-[#A0A6B5]">
                      <Box size={13} />
                    </div>
                    <div className="flex flex-col min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono font-semibold truncate">{batch.batchNumber || '-'}</span>
                        {batch.batchName && (
                          <span className="text-[11px] font-medium text-zinc-600 dark:text-[#A0A6B5] truncate">
                            ({batch.batchName})
                          </span>
                        )}
                      </div>
                      <span className="flex items-center gap-1 text-[10px] text-zinc-500 dark:text-[#6B7184] truncate font-mono mt-0.5">
                        <Tag size={10} className="shrink-0" />
                        <span className="truncate">{batch._productName || 'Unknown Product'}</span>
                        {batch._humanProductId && (
                          <>
                            <span>•</span>
                            <span>{batch._humanProductId}</span>
                          </>
                        )}
                        {batch._sku && (
                          <>
                            <span>•</span>
                            <span>{batch._sku}</span>
                          </>
                        )}
                      </span>
                    </div>
                    {batch.status && (
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border shrink-0 ${statusBadgeCls(batch.status)}`}>
                        {batch.status}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
