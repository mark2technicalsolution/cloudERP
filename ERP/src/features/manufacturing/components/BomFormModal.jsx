import React, { useState, useEffect, useMemo, useRef } from 'react';
import { X, Plus, Trash2, FileText, Package, Calendar } from 'lucide-react';
import { useGetProductsQuery } from '../../../api/inventory';
import { useAppDispatch } from '../../../app/hooks';
import { addAlert } from '../../notifications/notificationSlice';
import { useKeyboardShortcuts } from '../../../context/ShortcutContext';

export default function BomFormModal({ isOpen, onClose, onSubmit, initialBom = null }) {
  const dispatch = useAppDispatch();
  const companyId = JSON.parse(localStorage.getItem("selected_company"))?.id;
  const { data: products = [] } = useGetProductsQuery(companyId, { skip: !isOpen });

  const [bomNumber, setBomNumber] = useState('');
  const [name, setName] = useState('');
  const [productId, setProductId] = useState('');
  const [bomType, setBomType] = useState('STANDARD');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [effectiveTo, setEffectiveTo] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [description, setDescription] = useState('');
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (initialBom) {
      setBomNumber(initialBom.bomNumber || '');
      setName(initialBom.name || '');
      setProductId(initialBom.productId || '');
      setBomType(initialBom.type || initialBom.bomType || 'STANDARD');
      setEffectiveFrom(initialBom.effectiveFrom ? initialBom.effectiveFrom.slice(0, 10) : '');
      setEffectiveTo(initialBom.effectiveTo ? initialBom.effectiveTo.slice(0, 10) : '');
      setIsDefault(Boolean(initialBom.isDefault));
      setDescription(initialBom.description || '');
      setItems(initialBom.items || []);
    } else {
      setBomNumber(`BOM-${Date.now().toString().slice(-6)}`);
      setName('');
      setProductId(products.length > 0 ? products[0].id : '');
      setBomType('STANDARD');
      setEffectiveFrom(new Date().toISOString().slice(0, 10));
      setEffectiveTo('');
      setIsDefault(false);
      setDescription('');
      setItems([
        {
          productId: '',
          quantity: 1,
          uomId: '00000000-0000-0000-0000-000000000001',
          scrapPercentage: 0,
          wastagePercentage: 0,
          notes: ''
        }
      ]);
    }
  }, [initialBom, isOpen, products]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      dispatch(addAlert({ type: 'error', message: 'BOM Name is required' }));
      return;
    }
    if (!productId) {
      dispatch(addAlert({ type: 'error', message: 'Please select a finished product' }));
      return;
    }

    const validItems = items.filter((it) => it.productId && Number(it.quantity) > 0);
    if (validItems.length === 0) {
      dispatch(addAlert({ type: 'error', message: 'Please add at least one material component with quantity > 0' }));
      return;
    }

    const payload = {
      bomNumber: bomNumber.trim(),
      name: name.trim(),
      productId,
      bomType,
      effectiveFrom: effectiveFrom || null,
      effectiveTo: effectiveTo || null,
      isDefault,
      description: description.trim(),
      items: validItems.map((it, idx) => ({
        productId: it.productId,
        quantity: Number(it.quantity),
        uomId: it.uomId || '00000000-0000-0000-0000-000000000001',
        scrapPercentage: Number(it.scrapPercentage || 0),
        wastagePercentage: Number(it.wastagePercentage || 0),
        sequence: idx + 1,
        notes: it.notes || ''
      }))
    };

    onSubmit(payload);
  };

  const submitRef = useRef(null);
  const bomShortcuts = useMemo(() => (isOpen ? {
    SAVE_ACTIVE_FORM: () => submitRef.current?.({ preventDefault: () => {} }),
    EXIT_OR_CLOSE: () => onClose?.(),
  } : {}), [isOpen, onClose]);
  useKeyboardShortcuts(bomShortcuts, { priority: 10 });
  useEffect(() => {
    if (isOpen) {
      submitRef.current = handleSubmit;
    }
  });

  if (!isOpen) return null;

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        productId: products.length > 0 ? products[0].id : '',
        quantity: 1,
        uomId: '00000000-0000-0000-0000-000000000001',
        scrapPercentage: 0,
        wastagePercentage: 0,
        notes: ''
      }
    ]);
  };

  const handleRemoveItem = (index) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (index, field, value) => {
    setItems((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-3xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 px-6 py-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary dark:text-blue-400 flex items-center justify-center">
              <FileText size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-white">
                {initialBom ? 'Edit Bill of Materials' : 'Create Bill of Materials (BOM)'}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Define finished product engineering components and manufacturing ratios
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* General Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                BOM Number *
              </label>
              <input
                type="text"
                required
                value={bomNumber}
                onChange={(e) => setBomNumber(e.target.value)}
                placeholder="BOM-XXXX"
                className="w-full h-9 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-xs font-mono font-medium text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                BOM Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Standard Widget Assembly"
                className="w-full h-9 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-xs text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Finished Product *
              </label>
              <select
                required
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full h-9 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-xs text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-primary/20"
              >
                <option value="">Select Finished Good</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name || p.productName} ({p.sku || p.code || 'SKU'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                BOM Type
              </label>
              <select
                value={bomType}
                onChange={(e) => setBomType(e.target.value)}
                className="w-full h-9 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-xs text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-primary/20"
              >
                <option value="STANDARD">Standard Assembly</option>
                <option value="TEMPLATE">Template / Configurable</option>
                <option value="PHANTOM">Phantom / Sub-Assembly</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Effective From
              </label>
              <input
                type="date"
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
                className="w-full h-9 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-xs text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Effective To
              </label>
              <input
                type="date"
                value={effectiveTo}
                onChange={(e) => setEffectiveTo(e.target.value)}
                className="w-full h-9 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 text-xs text-zinc-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isDefault"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="w-4 h-4 rounded border-zinc-300 text-primary focus:ring-primary/20"
            />
            <label htmlFor="isDefault" className="text-xs font-medium text-zinc-700 dark:text-zinc-300 select-none">
              Mark as Default BOM for this finished product
            </label>
          </div>

          {/* Component Line Items Section */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider">
                Material Line Items
              </span>
              <button
                type="button"
                onClick={handleAddItem}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary dark:text-blue-400 hover:underline"
              >
                <Plus size={13} />
                <span>Add Material Row</span>
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
              <table className="w-full text-left text-xs min-w-[600px]">
                <thead className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-200 dark:border-zinc-700 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  <tr>
                    <th className="py-2.5 px-3">Component Product *</th>
                    <th className="py-2.5 px-2 w-28">Quantity *</th>
                    <th className="py-2.5 px-2 w-24">Scrap %</th>
                    <th className="py-2.5 px-2 w-24">Wastage %</th>
                    <th className="py-2.5 px-2">Notes</th>
                    <th className="py-2.5 px-2 w-10 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {items.map((item, index) => (
                    <tr key={index} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40">
                      <td className="py-2 px-3">
                        <select
                          required
                          value={item.productId}
                          onChange={(e) => handleItemChange(index, 'productId', e.target.value)}
                          className="w-full h-8 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 text-xs text-zinc-900 dark:text-white"
                        >
                          <option value="">Select Component</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name || p.productName} ({p.sku || p.code || 'SKU'})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          step="any"
                          min="0.0001"
                          required
                          value={item.quantity}
                          onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                          placeholder="1.0"
                          className="w-full h-8 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 text-xs font-mono text-zinc-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          step="any"
                          min="0"
                          max="100"
                          value={item.scrapPercentage}
                          onChange={(e) => handleItemChange(index, 'scrapPercentage', e.target.value)}
                          placeholder="0"
                          className="w-full h-8 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 text-xs font-mono text-zinc-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          step="any"
                          min="0"
                          max="100"
                          value={item.wastagePercentage}
                          onChange={(e) => handleItemChange(index, 'wastagePercentage', e.target.value)}
                          placeholder="0"
                          className="w-full h-8 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 text-xs font-mono text-zinc-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={item.notes || ''}
                          onChange={(e) => handleItemChange(index, 'notes', e.target.value)}
                          placeholder="Assembly step notes"
                          className="w-full h-8 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 text-xs text-zinc-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2 px-2 text-center">
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(index)}
                            className="p-1 rounded text-zinc-400 hover:text-red-500 transition-colors"
                            title="Remove line"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-dark text-white text-xs font-semibold shadow-xs transition-colors"
            >
              {initialBom ? 'Update BOM' : 'Create BOM'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
