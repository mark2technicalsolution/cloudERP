import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Edit2, MapPin, AlertCircle,
  Warehouse as WarehouseIcon, Trash2, LayoutDashboard, FileText
} from 'lucide-react';
import { 
  useWarehouseDetail, 
  useWarehouseDelete, 
  useWarehouseUpdate,
  WAREHOUSE_TYPES 
} from '../../../api/inventory';
import RequirePermission from '../../../components/common/RequirePermission';
import DetailsPageHeader from '../../../components/common/DetailsPageHeader';
import DetailsTabs from '../../../components/common/DetailsTabs';
import DetailsSection from '../../../components/common/DetailsSection';
import KeyValueGrid from '../../../components/common/KeyValueGrid';
import PageContainer from '../../../components/layout/PageContainer';
import WarehouseFormModal from '../components/WarehouseFormModal';
import WarehouseLocationManagement from '../components/WarehouseLocationManagement';
import { useAppDispatch } from '../../../app/hooks';
import { addAlert } from '../../notifications/notificationSlice';
import { confirmDialog } from '../../../utils/confirmDialog';
import { useRoutePath } from '../../../hooks/useRoutePath';

export default function WarehouseDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [expandedRowId, setExpandedRowId] = React.useState(null);
  const { buildPath } = useRoutePath();
  const dispatch = useAppDispatch();
  
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  // Fetch data
  const { warehouse, isLoading, error, refetch } = useWarehouseDetail(id);
  
  // Mutations
  const deleteWarehouse = useWarehouseDelete();
  const updateWarehouse = useWarehouseUpdate();

  const handleDelete = async () => {
    const confirmed = await confirmDialog({
      title: 'Delete Warehouse',
      message: 'Are you sure you want to delete this warehouse? This action cannot be undone.',
    });

    if (confirmed) {
      try {
        await deleteWarehouse.mutateAsync(id);
        dispatch(addAlert({ type: 'success', message: 'Warehouse deleted successfully' }));
        navigate('..', { relative: 'path' });
      } catch (err) {
        dispatch(addAlert({ type: 'error', message: err.response?.data?.message || 'Failed to delete warehouse' }));
      }
    }
  };

  const handleEditSubmit = async (payload) => {
    try {
      await updateWarehouse.mutateAsync({ id: payload.id, data: payload });
      dispatch(addAlert({ type: 'success', message: 'Warehouse updated successfully' }));
      setIsEditModalOpen(false);
      refetch();
    } catch (err) {
      dispatch(addAlert({ type: 'error', message: err.response?.data?.message || 'Failed to update warehouse' }));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[320px]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-4 border-zinc-200 dark:border-[#2A2F3D] border-t-zinc-900 dark:border-t-[#4C8DFF] rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-zinc-500 dark:text-[#A0A6B5]">Loading warehouse details...</p>
        </div>
      </div>
    );
  }

  if (error || !warehouse) {
    const errorMessage = error?.response?.status === 404 
      ? "Warehouse Not Found" 
      : (error?.message || "Warehouse Not Found");

    return (
      <div className="p-8 mt-6 max-w-lg mx-auto bg-white dark:bg-card-dark rounded-none border border-rose-200 dark:border-rose-900/40 shadow-sm text-center animate-fade-in">
        <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-lg flex items-center justify-center mx-auto mb-4">
          <AlertCircle size={24} />
        </div>
        <h2 className="text-xl font-bold text-zinc-900 mb-2">{errorMessage}</h2>
        <p className="text-sm text-zinc-500 mb-6">We couldn't find the requested warehouse record.</p>
        <button 
          onClick={() => navigate('..', { relative: 'path' })} 
          className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-sm font-semibold transition-colors"
        >
          Go Back
        </button>
      </div>
    );
  }

  const getTypeName = (val) => {
    return WAREHOUSE_TYPES.find(t => t.value === val)?.label || val;
  };

  const TABS = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'locations', label: 'Locations', icon: MapPin },
    { id: 'audit', label: 'Audit Log', icon: FileText },
  ];

  return (
    <div className="pb-0 bg-[var(--color-surface)] min-h-full flex flex-col">
      <DetailsPageHeader
        onBack={() => navigate('..', { relative: 'path' })}
        title={warehouse.warehouseName}
        badge={{ status: warehouse.status || 'ACTIVE' }}
        metadata={[{ icon: WarehouseIcon, label: `Code: ${warehouse.warehouseCode || '-'}` }]}
        actions={[
          {
            label: 'Edit',
            icon: Edit2,
            variant: 'primary',
            onClick: () => setIsEditModalOpen(true),
            permission: { module: 'INVENTORY', action: 'EDIT' },
          },
          {
            label: 'Delete',
            icon: Trash2,
            variant: 'danger',
            onClick: handleDelete,
            permission: { module: 'INVENTORY', action: 'DELETE' },
          },
        ]}
        bottomSlot={<DetailsTabs tabs={TABS} activeTab={activeTab} onChange={setActiveTab} />}
      />

      <PageContainer maxWidth="w-full" className="flex-1">
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-0 items-stretch border-b border-[var(--color-border)]">
            <DetailsSection title="Basic Information" icon={WarehouseIcon} className="h-full border-x-0 border-t-0 md:border-r">
              <KeyValueGrid
                className="lg:grid-cols-2 xl:grid-cols-2"
                items={[
                  { label: 'Type', value: getTypeName(warehouse.warehouseType) },
                  { label: 'Name', value: warehouse.warehouseName },
                  { label: 'Status', value: warehouse.status || 'ACTIVE' },
                ]}
              />
            </DetailsSection>

            <DetailsSection title="Location Details" icon={MapPin} className="h-full border-x-0 border-t-0">
              <KeyValueGrid
                className="lg:grid-cols-2 xl:grid-cols-2"
                items={[
                  {
                    label: 'Street',
                    value: [warehouse.addressLine1, warehouse.addressLine2].filter(Boolean).join(', '),
                    className: 'sm:col-span-2',
                  },
                  { label: 'City / State', value: [warehouse.city, warehouse.state].filter(Boolean).join(', ') },
                  { label: 'Country', value: warehouse.country },
                  { label: 'PIN / Zip', value: warehouse.pinCode, mono: true },
                ]}
              />
            </DetailsSection>
          </div>
        )}

        {activeTab === 'locations' && (
          <div>
            <WarehouseLocationManagement warehouseId={id} />
          </div>
        )}

        {activeTab === 'audit' && (
          <DetailsSection title="System Information" icon={FileText}>
            <KeyValueGrid
              items={[
                { label: 'Created At', value: (warehouse.audit?.created?.at || warehouse.createdAt) ? new Date(warehouse.audit?.created?.at || warehouse.createdAt).toLocaleString() : '-' },
                { label: 'Created By', value: warehouse.audit?.created?.by?.username || warehouse.createdByUsername || warehouse.createdBy || 'System', mono: false },
                { label: 'Last Updated', value: (warehouse.audit?.updated?.at || warehouse.updatedAt) ? new Date(warehouse.audit?.updated?.at || warehouse.updatedAt).toLocaleString() : '-' },
                { label: 'Last Updated By', value: warehouse.audit?.updated?.by?.username || warehouse.updatedByUsername || warehouse.updatedBy || 'System', mono: false },
                { label: 'Record ID', value: warehouse.id, mono: true },
                { label: 'Version', value: warehouse.version },
              ]}
            />
          </DetailsSection>
        )}
      </PageContainer>

      <WarehouseFormModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        initialData={warehouse}
      />
    </div>
  );
}
