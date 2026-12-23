import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Users } from 'lucide-react';
import { Customer, Order } from '../types/restaurant';
import { formatCurrency, isValidEmail, isValidPhone } from '../utils/format';
import { generateNextId } from '../utils/storage';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface CustomersPageProps {
  customers: Customer[];
  orders: Order[];
  onAddCustomer: (customer: Customer) => void;
  onUpdateCustomer: (customer: Customer) => void;
  onDeleteCustomer: (id: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

interface CustomerFormState {
  id: string;
  name: string;
  phone: string;
  email: string;
}

export const CustomersPage: React.FC<CustomersPageProps> = ({
  customers,
  orders,
  onAddCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [form, setForm] = useState<CustomerFormState>({ id: '', name: '', phone: '', email: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof CustomerFormState, string>>>({});
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

  const customerStats = useMemo(() => {
    const map = new Map<string, { orderCount: number; totalSpent: number }>();
    for (const order of orders) {
      if (order.status === 'Cancelled') continue;
      const prev = map.get(order.customerId) || { orderCount: 0, totalSpent: 0 };
      map.set(order.customerId, {
        orderCount: prev.orderCount + 1,
        totalSpent: prev.totalSpent + order.grandTotal,
      });
    }
    return map;
  }, [orders]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q)
      );
    });
  }, [customers, search]);

  const openAddModal = () => {
    setEditingCustomer(null);
    setForm({
      id: generateNextId('C', customers.map((c) => c.id)),
      name: '',
      phone: '',
      email: '',
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (customer: Customer) => {
    setEditingCustomer(customer);
    setForm({
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
    });
    setErrors({});
    setModalOpen(true);
  };

  const validate = (): boolean => {
    const next: Partial<Record<keyof CustomerFormState, string>> = {};
    if (!form.id.trim()) next.id = 'Customer ID is required.';
    if (!form.name.trim()) next.name = 'Customer Name is required.';
    if (!isValidPhone(form.phone)) next.phone = 'Phone number must be exactly 10 digits.';
    if (!isValidEmail(form.email)) next.email = 'Enter a valid email address.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      onNotify('error', 'Please fix the highlighted fields in the customer form.');
      return;
    }

    const record: Customer = {
      id: form.id.trim().toUpperCase(),
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim().toLowerCase(),
      createdAt: editingCustomer ? editingCustomer.createdAt : new Date().toISOString(),
    };

    if (editingCustomer) {
      onUpdateCustomer(record);
    } else {
      onAddCustomer(record);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-xl bg-white border border-[#E6DDD0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[#7C7266] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, email, or ID..."
            className="w-full rounded-lg border border-[#E6DDD0] bg-[#FAF6F0]/50 pl-9 pr-3 py-2 text-sm text-[#231F1A] placeholder:text-[#8A8074] focus:bg-white focus:border-[#D95D24]"
          />
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D95D24] px-4 py-2 text-sm font-medium text-white hover:bg-[#BF4D1A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Customer
        </button>
      </div>

      {/* Table */}
      <div className="rounded-xl bg-white border border-[#E6DDD0] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E6DDD0]">
          <p className="text-xs font-medium text-[#6B6257]">
            Showing <span className="font-mono text-[#231F1A]">{filteredCustomers.length}</span> of{' '}
            <span className="font-mono text-[#231F1A]">{customers.length}</span> customers
          </p>
        </div>

        {filteredCustomers.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Users className="h-8 w-8 text-[#C5BBAE] mx-auto" />
            <p className="mt-3 text-sm font-medium text-[#231F1A]">No customers found</p>
            <p className="mt-1 text-xs text-[#6B6257]">
              Adjust your search term or add a new customer record.
            </p>
            {customers.length === 0 && (
              <button
                type="button"
                onClick={openAddModal}
                className="mt-4 px-4 py-2 text-sm font-medium rounded-lg bg-[#D95D24] text-white hover:bg-[#BF4D1A] cursor-pointer"
              >
                Add First Customer
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6DDD0] bg-[#FAF6F0]/60 text-xs font-medium text-[#6B6257]">
                  <th className="py-3 px-5">Customer ID</th>
                  <th className="py-3 px-4">Customer Name</th>
                  <th className="py-3 px-4">Phone Number</th>
                  <th className="py-3 px-4">Email Address</th>
                  <th className="py-3 px-4 text-right">Orders</th>
                  <th className="py-3 px-4 text-right">Total Spent</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE8DC] text-sm">
                {filteredCustomers.map((customer) => {
                  const stats = customerStats.get(customer.id) || { orderCount: 0, totalSpent: 0 };
                  return (
                    <tr key={customer.id} className="hover:bg-[#FAF6F0]/50 transition-colors">
                      <td className="py-3 px-5 font-mono text-xs font-semibold text-[#574F45] whitespace-nowrap">
                        {customer.id}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#231F1A] whitespace-nowrap">
                        {customer.name}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#574F45] whitespace-nowrap">
                        {customer.phone}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#6B6257] whitespace-nowrap">
                        {customer.email}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#231F1A] whitespace-nowrap">
                        {stats.orderCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-medium tabular-nums text-[#1F7A4D] whitespace-nowrap">
                        {formatCurrency(stats.totalSpent)}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(customer)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E6DDD0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#231F1A] hover:bg-[#F3ECE1] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(customer)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#F5B7B7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        title={editingCustomer ? 'Edit Customer' : 'Add New Customer'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="cust-id" className="block text-xs font-medium text-[#574F45] mb-1">
              Customer ID <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="cust-id"
              type="text"
              value={form.id}
              onChange={(e) => setForm({ ...form, id: e.target.value })}
              disabled={Boolean(editingCustomer)}
              className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm font-mono text-[#231F1A] disabled:bg-[#F3ECE1] disabled:text-[#6B6257]"
            />
            {errors.id && <p className="mt-1 text-xs text-[#B91C1C]">{errors.id}</p>}
          </div>

          <div>
            <label htmlFor="cust-name" className="block text-xs font-medium text-[#574F45] mb-1">
              Customer Name <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="cust-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Suresh Babu"
              className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
            />
            {errors.name && <p className="mt-1 text-xs text-[#B91C1C]">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="cust-phone" className="block text-xs font-medium text-[#574F45] mb-1">
              Phone Number (10 digits) <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="cust-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })}
              placeholder="e.g. 9840123456"
              className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm font-mono text-[#231F1A]"
            />
            {errors.phone && <p className="mt-1 text-xs text-[#B91C1C]">{errors.phone}</p>}
          </div>

          <div>
            <label htmlFor="cust-email" className="block text-xs font-medium text-[#574F45] mb-1">
              Email Address <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="cust-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="e.g. suresh@example.com"
              className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
            />
            {errors.email && <p className="mt-1 text-xs text-[#B91C1C]">{errors.email}</p>}
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#EFE8DC]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-[#E6DDD0] bg-white text-[#231F1A] hover:bg-[#F3ECE1] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#D95D24] text-white hover:bg-[#BF4D1A] cursor-pointer"
            >
              {editingCustomer ? 'Save Changes' : 'Add Customer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Customer"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}" (${deleteTarget.id})? Past orders placed by this customer will remain in order history.`
            : ''
        }
        confirmLabel="Delete Customer"
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteCustomer(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
