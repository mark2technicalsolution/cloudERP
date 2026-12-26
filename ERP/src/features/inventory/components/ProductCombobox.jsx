import React, { useState, useEffect, useRef, useMemo, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Search, Check, Package, Tag, Loader2, X } from 'lucide-react';
import useDebounce from '../../../hooks/useDebounce';
import { useProductList, useProductDetail } from '../../../api/inventory/hooks/useProduct';

export default function ProductCombobox({
  value,
  onChange,
  placeholder = 'Search product by name, SKU, or Product ID...',
  disabled = false,
  error = false,
  required = false,
  autoFocus = false,
  batches = [],
  className = '',
  inputClassName = '',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0, openUpward: false });

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  const debouncedSearch = useDebounce(searchTerm, 300);

  // Load all products (no restrictive status filters)
  const {
    products: allProducts = [],
    isFetching: isAllFetching,
  } = useProductList({}, { page: 0, size: 1000 }, { skip: !isOpen && !value });

  // Server-side search query merged with local filtering
  const {
    products: searchResults = [],
    isFetching: isSearching,
  } = useProductList(
    { searchKey: debouncedSearch.trim() },
    { page: 0, size: 50 },
    { skip: !isOpen || debouncedSearch.trim() === '' }
  );

  const foundInLists = useMemo(() => {
    if (!value) return null;
    return (
      allProducts.find((p) => String(p.id) === String(value)) ||
      searchResults.find((p) => String(p.id) === String(value)) ||
      null
    );
  }, [value, allProducts, searchResults]);

  // Fall back to useProductDetail if an initial productId is not in the loaded list
  const { product: detailProduct } = useProductDetail(value, {
    enabled: Boolean(value && !foundInLists),
  });

  const selectedProduct = foundInLists || (detailProduct && String(detailProduct.id) === String(value) ? detailProduct : null);

  const batchesByProductId = useMemo(() => {
    const map = new Map();
    if (Array.isArray(batches)) {
      batches.forEach((b) => {
        if (!b?.productId) return;
        const key = String(b.productId);
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(b);
      });
    }
    return map;
  }, [batches]);

  const displayProducts = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    if (!term) return allProducts;

    const localFiltered = allProducts.filter((p) => {
      const name = String(p.productName || p.name || '').toLowerCase();
      const sku = String(p.sku || p.productCode || '').toLowerCase();
      const humanId = String(p.productId || '').toLowerCase();
      const barcode = String(p.barcode || '').toLowerCase();
      const productBatches = batchesByProductId.get(String(p.id)) || [];
      const batchMatch = productBatches.some((b) => {
        const bName = String(b.batchName || '').toLowerCase();
        const bNum = String(b.batchNumber || '').toLowerCase();
        return bName.includes(term) || bNum.includes(term);
      });
      return name.includes(term) || sku.includes(term) || humanId.includes(term) || barcode.includes(term) || batchMatch;
    });

    const map = new Map();
    [...localFiltered, ...searchResults].forEach((p) => {
      if (p && p.id) map.set(p.id, p);
    });
    return Array.from(map.values());
  }, [allProducts, searchResults, debouncedSearch, batchesByProductId]);

  const isFetching = isSearching || (debouncedSearch.trim() === '' && isAllFetching);

  const getLabel = (p) => {
    if (!p) return '';
    const name = p.productName || p.name || '';
    const sku = p.sku || p.productCode || '';
    return sku ? `${name} (${sku})` : name || String(p.id || '');
  };

  // Update input text when closed or selected product resolves
  useEffect(() => {
    if (!isOpen) {
      if (selectedProduct) {
        setSearchTerm(getLabel(selectedProduct));
      } else if (!value) {
        setSearchTerm('');
      }
    }
  }, [selectedProduct, value, isOpen]);

  // Position portal dropdown via getBoundingClientRect
  const updatePosition = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < 240 && rect.top > spaceBelow;
    const width = Math.max(rect.width, 260);
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));

    setCoords({
      top: openUpward ? 'auto' : rect.bottom + 4,
      bottom: openUpward ? window.innerHeight - rect.top + 4 : 'auto',
      left,
      width,
      maxWidth: 'calc(100vw - 16px)',
      openUpward,
    });
  }, []);

  useLayoutEffect(() => {
    if (isOpen) {
      updatePosition();
    }
  }, [isOpen, updatePosition, displayProducts.length]);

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

  // Click outside to close
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event) => {
      const clickedTrigger = containerRef.current && containerRef.current.contains(event.target);
      const clickedDropdown = dropdownRef.current && dropdownRef.current.contains(event.target);
      if (!clickedTrigger && !clickedDropdown) {
        setIsOpen(false);
        setActiveIndex(-1);
        if (selectedProduct) {
          setSearchTerm(getLabel(selectedProduct));
        } else if (!value) {
          setSearchTerm('');
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, selectedProduct, value]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [debouncedSearch, displayProducts.length]);

  const handleSelect = (product) => {
    onChange(product.id, product);
    setSearchTerm(getLabel(product));
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < displayProducts.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter') {
      if (activeIndex >= 0 && activeIndex < displayProducts.length) {
        e.preventDefault();
        handleSelect(displayProducts[activeIndex]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  const defaultInputCls = `w-full h-9 pl-8 pr-8 rounded-md border text-xs bg-white dark:bg-[#1D212C] text-zinc-900 dark:text-[#E6E8EE] placeholder-zinc-400 dark:placeholder-[#6B7184] outline-none transition-colors focus:ring-2 ${
    error
      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20'
      : 'border-zinc-200 dark:border-[#2A2F3D] focus:border-primary focus:ring-primary/20'
  } ${disabled ? 'bg-zinc-100 dark:bg-[#161922] text-zinc-500 cursor-not-allowed opacity-70' : ''}`;

  return (
    <div className={`relative w-full ${className}`} ref={containerRef}>
      <div className="relative">
        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          autoFocus={autoFocus}
          disabled={disabled}
          required={required && !value}
          placeholder={placeholder}
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            if (!isOpen) setIsOpen(true);
            if (e.target.value === '') {
              onChange('', null);
            }
          }}
          onFocus={() => {
            if (!disabled) {
              setIsOpen(true);
              if (selectedProduct) {
                setSearchTerm(getLabel(selectedProduct));
              }
            }
          }}
          onKeyDown={handleKeyDown}
          className={inputClassName || defaultInputCls}
        />
        {isFetching && (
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
              onChange('', null);
              setSearchTerm('');
              setIsOpen(true);
              inputRef.current?.focus();
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-[#E6E8EE] transition-colors focus:outline-none"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {isOpen && !disabled && createPortal(
        <div
          ref={dropdownRef}
          data-product-combobox-dropdown="true"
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
          <div className="max-h-[240px] overflow-y-auto overflow-x-hidden p-1">
            {isFetching && displayProducts.length === 0 && (
              <div className="py-6 flex items-center justify-center gap-2 text-xs text-zinc-500 dark:text-[#6B7184]">
                <Loader2 size={14} className="animate-spin" />
                <span>Loading products...</span>
              </div>
            )}

            {!isFetching && displayProducts.length === 0 && (
              <div className="py-6 text-center text-xs text-zinc-500 dark:text-[#6B7184]">
                No products found
              </div>
            )}

            {displayProducts.map((product, index) => {
              const isSelected = String(value) === String(product.id);
              const isHighlighted = activeIndex === index;
              const pName = product.productName || product.name || 'Unnamed Product';
              const pSku = product.sku || product.productCode || '';
              const pHumanId = product.productId || '';
              const pBatches = batchesByProductId.get(String(product.id)) || [];
              const term = debouncedSearch.trim().toLowerCase();
              const matchedBatch = term
                ? pBatches.find((b) =>
                    String(b.batchName || '').toLowerCase().includes(term) ||
                    String(b.batchNumber || '').toLowerCase().includes(term)
                  )
                : pBatches[0];
              const batchLabel = matchedBatch ? (matchedBatch.batchName || matchedBatch.batchNumber) : '';

              return (
                <button
                  key={product.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleSelect(product)}
                  className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                    isSelected
                      ? 'bg-primary/5 dark:bg-primary/20 font-medium text-primary dark:text-[#4C8DFF]'
                      : isHighlighted
                      ? 'bg-zinc-100 dark:bg-[#222736] text-zinc-900 dark:text-[#E6E8EE]'
                      : 'text-zinc-700 dark:text-[#A0A6B5] hover:bg-zinc-100 dark:hover:bg-[#222736] hover:text-zinc-900 dark:hover:text-[#E6E8EE]'
                  }`}
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-zinc-100 dark:bg-[#1D212C] text-zinc-500 dark:text-[#A0A6B5]">
                    <Package size={13} />
                  </div>
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className={`truncate ${isSelected ? 'font-bold' : 'font-semibold'}`}>
                      {pName}
                    </span>
                    <span className="flex items-center gap-1 text-[10px] text-zinc-500 dark:text-[#6B7184] truncate font-mono mt-0.5">
                      <Tag size={10} className="shrink-0" />
                      {pHumanId && (
                        <>
                          <span className="text-zinc-700 dark:text-[#A0A6B5] font-semibold">{pHumanId}</span>
                          <span>•</span>
                        </>
                      )}
                      <span>{pSku || 'No SKU'}</span>
                      {batchLabel && (
                        <>
                          <span>•</span>
                          <span className="text-emerald-700 dark:text-emerald-400">Batch: {batchLabel}</span>
                        </>
                      )}
                      {product.productType && (
                        <>
                          <span>•</span>
                          <span>{product.productType}</span>
                        </>
                      )}
                    </span>
                  </div>
                  {isSelected && <Check className="ml-auto h-4 w-4 text-primary shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
