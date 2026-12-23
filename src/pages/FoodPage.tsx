import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, UtensilsCrossed } from 'lucide-react';
import { AvailabilityStatus, FoodItem } from '../types/restaurant';
import { FOOD_CATEGORIES } from '../data/sampleData';
import { formatCurrency } from '../utils/format';
import { generateNextId } from '../utils/storage';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { AvailabilityLabel } from '../components/StatusLabels';

interface FoodPageProps {
  foods: FoodItem[];
  onAddFood: (food: FoodItem) => void;
  onUpdateFood: (food: FoodItem) => void;
  onDeleteFood: (id: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

interface FoodFormState {
  id: string;
  name: string;
  category: string;
  price: string;
  availability: AvailabilityStatus;
}

export const FoodPage: React.FC<FoodPageProps> = ({
  foods,
  onAddFood,
  onUpdateFood,
  onDeleteFood,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [availabilityFilter, setAvailabilityFilter] = useState<'All' | AvailabilityStatus>('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const [form, setForm] = useState<FoodFormState>({
    id: '',
    name: '',
    category: FOOD_CATEGORIES[0],
    price: '',
    availability: 'Available',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FoodFormState, string>>>({});
  const [deleteTarget, setDeleteTarget] = useState<FoodItem | null>(null);

  const categories = useMemo(() => {
    const custom = foods.map((f) => f.category);
    return ['All', ...Array.from(new Set([...FOOD_CATEGORIES, ...custom]))];
  }, [foods]);

  const filteredFoods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return foods.filter((food) => {
      const matchesSearch =
        !q ||
        food.name.toLowerCase().includes(q) ||
        food.id.toLowerCase().includes(q) ||
        food.category.toLowerCase().includes(q);
      const matchesCategory = categoryFilter === 'All' || food.category === categoryFilter;
      const matchesAvailability =
        availabilityFilter === 'All' || food.availability === availabilityFilter;
      return matchesSearch && matchesCategory && matchesAvailability;
    });
  }, [foods, search, categoryFilter, availabilityFilter]);

  const openAddModal = () => {
    setEditingFood(null);
    setForm({
      id: generateNextId('F', foods.map((f) => f.id)),
      name: '',
      category: FOOD_CATEGORIES[0],
      price: '',
      availability: 'Available',
    });
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (food: FoodItem) => {
    setEditingFood(food);
    setForm({
      id: food.id,
      name: food.name,
      category: food.category,
      price: String(food.price),
      availability: food.availability,
    });
    setErrors({});
    setModalOpen(true);
  };

  const validate = (): boolean => {
    const next: Partial<Record<keyof FoodFormState, string>> = {};
    const trimmedId = form.id.trim();
    const trimmedName = form.name.trim();
    const priceNum = Number(form.price);

    if (!trimmedId) {
      next.id = 'Food ID is required.';
    } else if (
      foods.some((f) => f.id.toLowerCase() === trimmedId.toLowerCase() && f.id !== editingFood?.id)
    ) {
      next.id = 'This Food ID already exists.';
    }

    if (!trimmedName) next.name = 'Food Name is required.';
    if (!form.category.trim()) next.category = 'Category is required.';
    if (!form.price.trim() || Number.isNaN(priceNum) || priceNum <= 0) {
      next.price = 'Enter a valid price greater than ₹0.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      onNotify('error', 'Please fix the highlighted fields in the food form.');
      return;
    }

    const record: FoodItem = {
      id: form.id.trim().toUpperCase(),
      name: form.name.trim(),
      category: form.category.trim(),
      price: Number(Number(form.price).toFixed(2)),
      availability: form.availability,
    };

    if (editingFood) {
      onUpdateFood(record);
    } else {
      onAddFood(record);
    }
    setModalOpen(false);
  };

  const toggleAvailability = (food: FoodItem) => {
    const nextStatus: AvailabilityStatus =
      food.availability === 'Available' ? 'Unavailable' : 'Available';
    onUpdateFood({ ...food, availability: nextStatus });
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-xl bg-white border border-[#E6DDD0] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-[#7C7266] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search food name or ID..."
              className="w-full rounded-lg border border-[#E6DDD0] bg-[#FAF6F0]/50 pl-9 pr-3 py-2 text-sm text-[#231F1A] placeholder:text-[#8A8074] focus:bg-white focus:border-[#D95D24]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A] focus:border-[#D95D24]"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <select
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value as 'All' | AvailabilityStatus)}
            aria-label="Filter by availability"
            className="rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A] focus:border-[#D95D24]"
          >
            <option value="All">All Statuses</option>
            <option value="Available">Available Only</option>
            <option value="Unavailable">Unavailable Only</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D95D24] px-4 py-2 text-sm font-medium text-white hover:bg-[#BF4D1A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Food Item
        </button>
      </div>

      {/* Food Table */}
      <div className="rounded-xl bg-white border border-[#E6DDD0] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E6DDD0]">
          <p className="text-xs font-medium text-[#6B6257]">
            Showing <span className="font-mono text-[#231F1A]">{filteredFoods.length}</span> of{' '}
            <span className="font-mono text-[#231F1A]">{foods.length}</span> menu items
          </p>
        </div>

        {filteredFoods.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <UtensilsCrossed className="h-8 w-8 text-[#C5BBAE] mx-auto" />
            <p className="mt-3 text-sm font-medium text-[#231F1A]">No matching food items found</p>
            <p className="mt-1 text-xs text-[#6B6257]">
              Try adjusting your search filter or add a new menu item.
            </p>
            {foods.length === 0 && (
              <button
                type="button"
                onClick={openAddModal}
                className="mt-4 px-4 py-2 text-sm font-medium rounded-lg bg-[#D95D24] text-white hover:bg-[#BF4D1A] cursor-pointer"
              >
                Add First Food Item
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6DDD0] bg-[#FAF6F0]/60 text-xs font-medium text-[#6B6257]">
                  <th className="py-3 px-5">Food ID</th>
                  <th className="py-3 px-4">Food Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Price (₹)</th>
                  <th className="py-3 px-4">Availability</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE8DC] text-sm">
                {filteredFoods.map((food) => (
                  <tr key={food.id} className="hover:bg-[#FAF6F0]/50 transition-colors">
                    <td className="py-3 px-5 font-mono text-xs font-semibold text-[#574F45] whitespace-nowrap">
                      {food.id}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#231F1A] whitespace-nowrap">
                      {food.name}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#6B6257] whitespace-nowrap">
                      {food.category}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-medium tabular-nums text-[#231F1A] whitespace-nowrap">
                      {formatCurrency(food.price)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleAvailability(food)}
                        title="Click to toggle availability"
                        className="cursor-pointer hover:opacity-80 transition-opacity"
                      >
                        <AvailabilityLabel status={food.availability} />
                      </button>
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(food)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E6DDD0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#231F1A] hover:bg-[#F3ECE1] cursor-pointer"
                          aria-label={`Edit ${food.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(food)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#F5B7B7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                          aria-label={`Delete ${food.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        title={editingFood ? 'Edit Food Item' : 'Add New Food Item'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="food-id" className="block text-xs font-medium text-[#574F45] mb-1">
                Food ID <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="food-id"
                type="text"
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                disabled={Boolean(editingFood)}
                className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm font-mono text-[#231F1A] disabled:bg-[#F3ECE1] disabled:text-[#6B6257]"
              />
              {errors.id && <p className="mt-1 text-xs text-[#B91C1C]">{errors.id}</p>}
            </div>

            <div>
              <label htmlFor="food-price" className="block text-xs font-medium text-[#574F45] mb-1">
                Price (₹) <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="food-price"
                type="number"
                min="1"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="e.g. 220"
                className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm font-mono text-[#231F1A]"
              />
              {errors.price && <p className="mt-1 text-xs text-[#B91C1C]">{errors.price}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="food-name" className="block text-xs font-medium text-[#574F45] mb-1">
              Food Name <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="food-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Chicken Biryani"
              className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
            />
            {errors.name && <p className="mt-1 text-xs text-[#B91C1C]">{errors.name}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="food-category" className="block text-xs font-medium text-[#574F45] mb-1">
                Category <span className="text-[#B91C1C]">*</span>
              </label>
              <select
                id="food-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
              >
                {FOOD_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && <p className="mt-1 text-xs text-[#B91C1C]">{errors.category}</p>}
            </div>

            <div>
              <label htmlFor="food-availability" className="block text-xs font-medium text-[#574F45] mb-1">
                Availability <span className="text-[#B91C1C]">*</span>
              </label>
              <select
                id="food-availability"
                value={form.availability}
                onChange={(e) =>
                  setForm({ ...form, availability: e.target.value as AvailabilityStatus })
                }
                className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
              >
                <option value="Available">Available</option>
                <option value="Unavailable">Unavailable</option>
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
              {editingFood ? 'Save Changes' : 'Add Food Item'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Food Item"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}" (${deleteTarget.id})? Existing order history will keep its recorded item name and price.`
            : ''
        }
        confirmLabel="Delete Item"
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteFood(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
