import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Users, Grid2x2 } from 'lucide-react';
import { RestaurantTable, TableStatus } from '../types/restaurant';
import { TABLE_SECTIONS } from '../data/sampleData';
import { generateNextId } from '../utils/storage';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { TableStatusLabel } from '../components/StatusLabels';

interface TablesPageProps {
  tables: RestaurantTable[];
  onAddTable: (table: RestaurantTable) => void;
  onUpdateTable: (table: RestaurantTable) => void;
  onDeleteTable: (id: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

interface TableFormState {
  id: string;
  number: string;
  capacity: string;
  section: string;
  status: TableStatus;
}

export const TablesPage: React.FC<TablesPageProps> = ({
  tables,
  onAddTable,
  onUpdateTable,
  onDeleteTable,
  onNotify,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | TableStatus>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<RestaurantTable | null>(null);
  const [form, setForm] = useState<TableFormState>({
    id: '',
    number: '',
    capacity: '4',
    section: TABLE_SECTIONS[0],
    status: 'Available',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof TableFormState, string>>>({});
  const [deleteTarget, setDeleteTarget] = useState<RestaurantTable | null>(null);

  const summary = useMemo(() => {
    return {
      total: tables.length,
      available: tables.filter((t) => t.status === 'Available').length,
      occupied: tables.filter((t) => t.status === 'Occupied').length,
      reserved: tables.filter((t) => t.status === 'Reserved').length,
      totalSeats: tables.reduce((sum, t) => sum + t.capacity, 0),
    };
  }, [tables]);

  const filteredTables = useMemo(() => {
    return statusFilter === 'All' ? tables : tables.filter((t) => t.status === statusFilter);
  }, [tables, statusFilter]);

  const openAddModal = () => {
    const nextId = generateNextId('T', tables.map((t) => t.id), 2);
    const nextNum = tables.length + 1;
    setEditingTable(null);
    setForm({
      id: nextId,
      number: `Table ${nextNum}`,
      capacity: '4',
      section: TABLE_SECTIONS[0],
      status: 'Available',
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (table: RestaurantTable) => {
    setEditingTable(table);
    setForm({
      id: table.id,
      number: table.number,
      capacity: String(table.capacity),
      section: table.section,
      status: table.status,
    });
    setErrors({});
    setModalOpen(true);
  };

  const validate = (): boolean => {
    const next: Partial<Record<keyof TableFormState, string>> = {};
    const cap = Number(form.capacity);
    if (!form.number.trim()) next.number = 'Table Name / Number is required.';
    if (!form.capacity.trim() || Number.isNaN(cap) || cap < 1 || cap > 30) {
      next.capacity = 'Enter seating capacity between 1 and 30.';
    }
    if (!form.section.trim()) next.section = 'Section is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      onNotify('error', 'Please fix the highlighted fields in the table form.');
      return;
    }

    const record: RestaurantTable = {
      id: form.id.trim().toUpperCase(),
      number: form.number.trim(),
      capacity: Math.round(Number(form.capacity)),
      section: form.section.trim(),
      status: form.status,
    };

    if (editingTable) {
      onUpdateTable(record);
    } else {
      onAddTable(record);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Status Filter Strip & Add Button */}
      <div className="rounded-xl bg-white border border-[#E6DDD0] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3ECE1] rounded-lg w-fit">
          {(['All', 'Available', 'Occupied', 'Reserved'] as const).map((status) => {
            const count =
              status === 'All'
                ? summary.total
                : status === 'Available'
                  ? summary.available
                  : status === 'Occupied'
                    ? summary.occupied
                    : summary.reserved;
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-[#231F1A] shadow-sm'
                    : 'text-[#6B6257] hover:text-[#231F1A]'
                }`}
              >
                {status} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4">
          <span className="text-xs text-[#6B6257] hidden sm:inline">
            Total seating: <strong className="font-mono text-[#231F1A]">{summary.totalSeats}</strong> seats
          </span>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D95D24] px-4 py-2 text-sm font-medium text-white hover:bg-[#BF4D1A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Table
          </button>
        </div>
      </div>

      {/* Visual Table Grid */}
      {filteredTables.length === 0 ? (
        <div className="rounded-xl bg-white border border-[#E6DDD0] px-6 py-14 text-center">
          <Grid2x2 className="h-8 w-8 text-[#C5BBAE] mx-auto" />
          <p className="mt-3 text-sm font-medium text-[#231F1A]">No tables match this filter</p>
          <p className="mt-1 text-xs text-[#6B6257]">
            Add a dining table or switch to another status filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredTables.map((table) => (
            <div
              key={table.id}
              className="rounded-xl bg-white border border-[#E6DDD0] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs text-[#6B6257]">{table.id}</p>
                    <h3 className="font-display text-lg font-semibold text-[#231F1A] mt-0.5">
                      {table.number}
                    </h3>
                  </div>
                  <TableStatusLabel status={table.status} />
                </div>

                <div className="mt-3 flex items-center gap-4 text-xs text-[#574F45]">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[#7C7266]" />
                    <span className="font-mono tabular-nums">{table.capacity}</span> seats
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{table.section}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-[#EFE8DC] space-y-2.5">
                <label className="block">
                  <span className="sr-only">Update status for {table.number}</span>
                  <select
                    value={table.status}
                    onChange={(e) =>
                      onUpdateTable({ ...table, status: e.target.value as TableStatus })
                    }
                    className="w-full rounded-lg border border-[#E6DDD0] bg-[#FAF6F0]/60 px-2.5 py-1.5 text-xs font-medium text-[#231F1A] focus:bg-white focus:border-[#D95D24]"
                  >
                    <option value="Available">Status: Available</option>
                    <option value="Occupied">Status: Occupied</option>
                    <option value="Reserved">Status: Reserved</option>
                  </select>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(table)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-md border border-[#E6DDD0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#231F1A] hover:bg-[#F3ECE1] cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(table)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-md border border-[#F5B7B7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        title={editingTable ? 'Edit Table Details' : 'Add Restaurant Table'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="table-id" className="block text-xs font-medium text-[#574F45] mb-1">
                Table ID
              </label>
              <input
                id="table-id"
                type="text"
                value={form.id}
                disabled
                className="w-full rounded-lg border border-[#E6DDD0] bg-[#F3ECE1] px-3 py-2 text-sm font-mono text-[#6B6257]"
              />
            </div>
            <div>
              <label htmlFor="table-cap" className="block text-xs font-medium text-[#574F45] mb-1">
                Seating Capacity <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="table-cap"
                type="number"
                min="1"
                max="30"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm font-mono text-[#231F1A]"
              />
              {errors.capacity && <p className="mt-1 text-xs text-[#B91C1C]">{errors.capacity}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="table-number" className="block text-xs font-medium text-[#574F45] mb-1">
              Table Name / Number <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="table-number"
              type="text"
              value={form.number}
              onChange={(e) => setForm({ ...form, number: e.target.value })}
              placeholder="e.g. Table 9"
              className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
            />
            {errors.number && <p className="mt-1 text-xs text-[#B91C1C]">{errors.number}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="table-section" className="block text-xs font-medium text-[#574F45] mb-1">
                Section <span className="text-[#B91C1C]">*</span>
              </label>
              <select
                id="table-section"
                value={form.section}
                onChange={(e) => setForm({ ...form, section: e.target.value })}
                className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
              >
                {TABLE_SECTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="table-status" className="block text-xs font-medium text-[#574F45] mb-1">
                Initial Status
              </label>
              <select
                id="table-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as TableStatus })}
                className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
              >
                <option value="Available">Available</option>
                <option value="Occupied">Occupied</option>
                <option value="Reserved">Reserved</option>
              </select>
            </div>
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
              {editingTable ? 'Save Changes' : 'Add Table'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Table"
        message={
          deleteTarget
            ? `Are you sure you want to delete ${deleteTarget.number} (${deleteTarget.id})?`
            : ''
        }
        confirmLabel="Delete Table"
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteTable(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
