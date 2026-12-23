import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { SidebarProvider } from '../layouts/SidebarContext';
import CompanySidebarShell from '../layouts/CompanySidebarShell';
import SidebarNavItem from '../layouts/SidebarNavItem';
import Modal from '../components/common/Modal';
import ConfirmModal from '../components/common/ConfirmModal';
import { formatCurrency } from '../utils/formatters';
import { saleSession } from '../features/sales/invoiceSale';
import '../index.css';

const menu = { id: 'shop', label: 'Shop', children: [{ id: 'stock', label: 'Stock', path: '/stock' }] };

function Shop() {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [sale] = useState(saleSession);
  const [writes, setWrites] = useState(0);
  const [message, setMessage] = useState('');
  const print = async () => {
    try {
      await sale.submit(async () => {
        setWrites(n => n + 1);
        return { id: 'INV-1' };
      }, async id => {
        if (!message) throw Error('PDF unavailable');
        setMessage(id);
      });
    } catch (error) {
      setMessage(error.message);
    }
  };
  return <>
    <button id="start" onClick={() => setOpen(true)}>Invoice</button>
    <button id="menu" onClick={() => setMobile(true)}>Navigation</button>
    <CompanySidebarShell desktopSidebarOpen={false} mobileSidebarOpen={mobile}
      closeMobile={() => setMobile(false)} sidebarContent={<SidebarNavItem item={menu} onLinkClick={() => setMobile(false)} location={{ pathname: '/' }} />} />
    <Modal title="Invoice" isOpen={open} onClose={() => setOpen(false)}>
      <div className="transaction-view transaction-address">
        <label className="transaction-label" htmlFor="street">Street</label>
        <input id="street" className="input-field transaction-field" />
        <output className="transaction-amount">{formatCurrency(1234567.5)}</output>
        <button id="print" onClick={print}>Print</button>
        <span id="result">{writes} {message}</span>
        <button id="review" onClick={() => setConfirm(true)}>Review</button>
      </div>
      <ConfirmModal title="Confirm invoice" open={confirm} message="Post this invoice?"
        isDestructive={false} onConfirm={() => setConfirm(false)} onCancel={() => setConfirm(false)} />
    </Modal>
  </>;
}

createRoot(document.getElementById('root')).render(
  <MemoryRouter><SidebarProvider><Shop /></SidebarProvider></MemoryRouter>
);
