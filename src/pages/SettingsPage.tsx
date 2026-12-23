import React, { useRef, useState } from 'react';
import { Save, Download, Upload, RotateCcw, Trash2 } from 'lucide-react';
import { RestaurantDatabase, RestaurantSettings } from '../types/restaurant';
import { downloadTextFile } from '../utils/format';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface SettingsPageProps {
  db: RestaurantDatabase;
  onSaveSettings: (settings: RestaurantSettings) => void;
  onResetSample: () => void;
  onClearAll: () => void;
  onImportDatabase: (data: RestaurantDatabase) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  db,
  onSaveSettings,
  onResetSample,
  onClearAll,
  onImportDatabase,
  onNotify,
}) => {
  const [form, setForm] = useState<RestaurantSettings>(db.settings);
  const [error, setError] = useState('');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim()) {
      setError('Restaurant Name is required.');
      return;
    }
    if (!form.address.trim()) {
      setError('Restaurant Address is required.');
      return;
    }
    if (Number.isNaN(Number(form.gstRate)) || Number(form.gstRate) < 0 || Number(form.gstRate) > 28) {
      setError('GST Rate must be between 0% and 28%.');
      return;
    }

    onSaveSettings({
      ...form,
      name: form.name.trim(),
      tagline: form.tagline.trim(),
      address: form.address.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      gstin: form.gstin.trim().toUpperCase(),
      gstRate: Number(form.gstRate),
      footerNote: form.footerNote.trim(),
    });
  };

  const handleExportJson = () => {
    downloadTextFile(
      'restaurant-db-backup.json',
      JSON.stringify(db, null, 2),
      'application/json',
    );
    onNotify('success', 'Backup exported to restaurant-db-backup.json.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as RestaurantDatabase;
        if (
          !parsed ||
          !Array.isArray(parsed.foods) ||
          !Array.isArray(parsed.customers) ||
          !Array.isArray(parsed.tables) ||
          !Array.isArray(parsed.orders)
        ) {
          onNotify('error', 'Invalid backup file format.');
          return;
        }
        onImportDatabase({
          foods: parsed.foods,
          customers: parsed.customers,
          tables: parsed.tables,
          orders: parsed.orders,
          settings: parsed.settings ? { ...db.settings, ...parsed.settings } : db.settings,
        });
        if (parsed.settings) {
          setForm({ ...db.settings, ...parsed.settings });
        }
      } catch {
        onNotify('error', 'Could not read the JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Restaurant Profile Form */}
      <section className="xl:col-span-7 rounded-xl bg-white border border-[#E6DDD0] p-6">
        <h2 className="font-display text-lg font-semibold text-[#231F1A]">
          Restaurant Profile &amp; Billing Details
        </h2>
        <p className="text-xs text-[#6B6257] mt-1 mb-5">
          These details appear in the navigation sidebar and on every printed GST invoice.
        </p>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-name" className="block text-xs font-medium text-[#574F45] mb-1">
                Restaurant Name <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="set-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
              />
            </div>

            <div>
              <label htmlFor="set-tagline" className="block text-xs font-medium text-[#574F45] mb-1">
                Tagline
              </label>
              <input
                id="set-tagline"
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="set-addr" className="block text-xs font-medium text-[#574F45] mb-1">
              Address <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="set-addr"
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-phone" className="block text-xs font-medium text-[#574F45] mb-1">
                Contact Phone
              </label>
              <input
                id="set-phone"
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm font-mono text-[#231F1A]"
              />
            </div>

            <div>
              <label htmlFor="set-email" className="block text-xs font-medium text-[#574F45] mb-1">
                Email Address
              </label>
              <input
                id="set-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-gstin" className="block text-xs font-medium text-[#574F45] mb-1">
                GSTIN Number
              </label>
              <input
                id="set-gstin"
                type="text"
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm font-mono text-[#231F1A]"
              />
            </div>

            <div>
              <label htmlFor="set-gst" className="block text-xs font-medium text-[#574F45] mb-1">
                Default GST Rate (%)
              </label>
              <input
                id="set-gst"
                type="number"
                min="0"
                max="28"
                step="0.5"
                value={form.gstRate}
                onChange={(e) => setForm({ ...form, gstRate: Number(e.target.value) })}
                className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm font-mono text-[#231F1A]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="set-footer" className="block text-xs font-medium text-[#574F45] mb-1">
              Invoice Footer Note
            </label>
            <input
              id="set-footer"
              type="text"
              value={form.footerNote}
              onChange={(e) => setForm({ ...form, footerNote: e.target.value })}
              className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-[#FEE2E2] px-3 py-2 text-xs font-medium text-[#991B1B]">
              {error}
            </p>
          )}

          <div className="pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#D95D24] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#BF4D1A] transition-colors cursor-pointer"
            >
              <Save className="h-4 w-4" />
              Save Settings
            </button>
          </div>
        </form>
      </section>

      {/* LocalStorage & Data Management */}
      <aside className="xl:col-span-5 space-y-5">
        <section className="rounded-xl bg-white border border-[#E6DDD0] p-6">
          <h2 className="font-display text-base font-semibold text-[#231F1A]">
            LocalStorage Database Summary
          </h2>
          <p className="text-xs text-[#6B6257] mt-1">
            All records persist automatically in your browser without any external server.
          </p>

          <dl className="mt-4 divide-y divide-[#EFE8DC] text-sm">
            <div className="py-2.5 flex justify-between">
              <dt className="text-[#574F45]">Food Items</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#231F1A]">
                {db.foods.length}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-[#574F45]">Customers</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#231F1A]">
                {db.customers.length}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-[#574F45]">Tables</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#231F1A]">
                {db.tables.length}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between">
              <dt className="text-[#574F45]">Orders</dt>
              <dd className="font-mono font-semibold tabular-nums text-[#231F1A]">
                {db.orders.length}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl bg-white border border-[#E6DDD0] p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-[#231F1A]">
            Backup &amp; Maintenance
          </h2>
          <p className="text-xs text-[#6B6257]">
            Export a JSON backup for your project submission or reset to fresh demo records.
          </p>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#E6DDD0] bg-white px-4 py-2.5 text-sm font-medium text-[#231F1A] hover:bg-[#F3ECE1] cursor-pointer"
            >
              <Download className="h-4 w-4 text-[#1F7A4D]" />
              Export Backup (JSON)
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#E6DDD0] bg-white px-4 py-2.5 text-sm font-medium text-[#231F1A] hover:bg-[#F3ECE1] cursor-pointer"
            >
              <Upload className="h-4 w-4 text-[#D95D24]" />
              Import Backup (JSON)
            </button>

            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#E6DDD0] bg-[#FAF6F0] px-4 py-2.5 text-sm font-medium text-[#231F1A] hover:bg-[#F3ECE1] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4 text-[#B45309]" />
              Reset to Sample Data
            </button>

            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#F5B7B7] bg-white px-4 py-2.5 text-sm font-medium text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
              Clear All Records
            </button>
          </div>
        </section>
      </aside>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset to Sample Data"
        message="This will replace all current food items, customers, tables, orders, and settings with the default sample dataset."
        confirmLabel="Reset Data"
        destructive={false}
        onConfirm={() => {
          onResetSample();
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear All Records"
        message="This will permanently delete all food items, customers, tables, and orders from LocalStorage. Your restaurant profile settings will be kept."
        confirmLabel="Clear Everything"
        destructive
        onConfirm={() => {
          onClearAll();
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
};
