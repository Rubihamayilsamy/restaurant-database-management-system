import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Trash2,
  ReceiptText,
  Minus,
  UserPlus,
  ClipboardList,
  ShoppingBag,
} from 'lucide-react';
import {
  Customer,
  FoodItem,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  RestaurantTable,
} from '../types/restaurant';
import {
  formatCurrency,
  formatDateTime,
  isValidEmail,
  isValidPhone,
} from '../utils/format';
import { generateNextId } from '../utils/storage';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { OrderStatusLabel, PaymentStatusLabel } from '../components/StatusLabels';

interface OrdersPageProps {
  foods: FoodItem[];
  customers: Customer[];
  tables: RestaurantTable[];
  orders: Order[];
  gstRate: number;
  initialMode?: 'history' | 'create';
  onCreateOrder: (order: Order, occupyTableId?: string) => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onDeleteOrder: (orderId: string) => void;
  onAddCustomer: (customer: Customer) => void;
  onViewBill: (orderId: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const OrdersPage: React.FC<OrdersPageProps> = ({
  foods,
  customers,
  tables,
  orders,
  gstRate,
  initialMode = 'history',
  onCreateOrder,
  onUpdateOrderStatus,
  onDeleteOrder,
  onAddCustomer,
  onViewBill,
  onNotify,
}) => {
  const [mode, setMode] = useState<'history' | 'create'>(initialMode);

  // History filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);

  // Order composer state
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(customers[0]?.id || '');
  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [selectedFoodId, setSelectedFoodId] = useState<string>(
    foods.find((f) => f.availability === 'Available')?.id || '',
  );
  const [quantityInput, setQuantityInput] = useState<string>('1');
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [orderStatus, setOrderStatus] = useState<OrderStatus>('Pending');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [notes, setNotes] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  // Inline new customer form
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustEmail, setNewCustEmail] = useState('');
  const [newCustError, setNewCustError] = useState('');

  const availableFoods = useMemo(
    () => foods.filter((f) => f.availability === 'Available'),
    [foods],
  );

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...orders]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .filter((order) => {
        const matchesStatus = statusFilter === 'All' || order.status === statusFilter;
        const matchesSearch =
          !q ||
          order.id.toLowerCase().includes(q) ||
          order.customerName.toLowerCase().includes(q) ||
          order.customerPhone.toLowerCase().includes(q) ||
          order.tableLabel.toLowerCase().includes(q);
        return matchesStatus && matchesSearch;
      });
  }, [orders, search, statusFilter]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.total, 0),
    [cart],
  );
  const gstAmount = Number(((subtotal * gstRate) / 100).toFixed(2));
  const grandTotal = Number((subtotal + gstAmount).toFixed(2));

  const handleAddItemToOrder = () => {
    setFormError('');
    const food = availableFoods.find((f) => f.id === selectedFoodId);
    const qty = parseInt(quantityInput, 10);

    if (!food) {
      setFormError('Please select an available food item.');
      return;
    }
    if (Number.isNaN(qty) || qty < 1) {
      setFormError('Quantity must be at least 1.');
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.foodId === food.id);
      if (existing) {
        return prev.map((item) =>
          item.foodId === food.id
            ? {
                ...item,
                quantity: item.quantity + qty,
                total: Number(((item.quantity + qty) * item.price).toFixed(2)),
              }
            : item,
        );
      }
      return [
        ...prev,
        {
          foodId: food.id,
          foodName: food.name,
          category: food.category,
          price: food.price,
          quantity: qty,
          total: Number((food.price * qty).toFixed(2)),
        },
      ];
    });
    setQuantityInput('1');
  };

  const handleUpdateQty = (foodId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.foodId !== foodId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          return {
            ...item,
            quantity: nextQty,
            total: Number((nextQty * item.price).toFixed(2)),
          };
        })
        .filter((item): item is OrderItem => item !== null),
    );
  };

  const handleRemoveCartItem = (foodId: string) => {
    setCart((prev) => prev.filter((item) => item.foodId !== foodId));
  };

  const handleCreateInlineCustomer = () => {
    setNewCustError('');
    if (!newCustName.trim()) {
      setNewCustError('Customer name is required.');
      return;
    }
    if (!isValidPhone(newCustPhone)) {
      setNewCustError('Phone number must be exactly 10 digits.');
      return;
    }
    if (!isValidEmail(newCustEmail)) {
      setNewCustError('Please enter a valid email address.');
      return;
    }

    const newCustomer: Customer = {
      id: generateNextId('C', customers.map((c) => c.id)),
      name: newCustName.trim(),
      phone: newCustPhone.trim(),
      email: newCustEmail.trim().toLowerCase(),
      createdAt: new Date().toISOString(),
    };
    onAddCustomer(newCustomer);
    setSelectedCustomerId(newCustomer.id);
    setNewCustName('');
    setNewCustPhone('');
    setNewCustEmail('');
    setShowNewCustomer(false);
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const customer = customers.find((c) => c.id === selectedCustomerId);
    if (!customer) {
      setFormError('Please select a customer or add a new customer first.');
      onNotify('error', 'Select a customer before placing the order.');
      return;
    }
    if (cart.length === 0) {
      setFormError('Add at least one food item to create an order.');
      onNotify('error', 'Order must contain at least one food item.');
      return;
    }

    const table = tables.find((t) => t.id === selectedTableId);
    const nextOrderId = generateNextId('ORD-', orders.map((o) => o.id), 4);

    const newOrder: Order = {
      id: nextOrderId,
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      customerEmail: customer.email,
      tableId: table ? table.id : '',
      tableLabel: table ? table.number : 'Takeaway',
      items: cart,
      subtotal,
      gstRate,
      gstAmount,
      grandTotal,
      status: orderStatus,
      paymentStatus: orderStatus === 'Completed' ? 'Paid' : 'Unpaid',
      paymentMethod,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };

    const occupyTableId =
      table && (orderStatus === 'Pending' || orderStatus === 'Preparing') ? table.id : undefined;

    onCreateOrder(newOrder, occupyTableId);

    // Reset form
    setCart([]);
    setNotes('');
    setSelectedTableId('');
    setOrderStatus('Pending');
    setMode('history');
  };

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#F3ECE1] rounded-lg">
          <button
            type="button"
            onClick={() => setMode('history')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'history'
                ? 'bg-white text-[#231F1A] shadow-sm'
                : 'text-[#6B6257] hover:text-[#231F1A]'
            }`}
          >
            <ClipboardList className="h-4 w-4" />
            Order History ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('create');
              if (!selectedCustomerId && customers[0]) setSelectedCustomerId(customers[0].id);
              if (!selectedFoodId && availableFoods[0]) setSelectedFoodId(availableFoods[0].id);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'create'
                ? 'bg-white text-[#231F1A] shadow-sm'
                : 'text-[#6B6257] hover:text-[#231F1A]'
            }`}
          >
            <Plus className="h-4 w-4" />
            New Order
          </button>
        </div>

        {mode === 'history' && (
          <button
            type="button"
            onClick={() => {
              setMode('create');
              if (!selectedCustomerId && customers[0]) setSelectedCustomerId(customers[0].id);
              if (!selectedFoodId && availableFoods[0]) setSelectedFoodId(availableFoods[0].id);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D95D24] px-4 py-2 text-sm font-medium text-white hover:bg-[#BF4D1A] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Create New Order
          </button>
        )}
      </div>

      {/* CREATE NEW ORDER MODE */}
      {mode === 'create' ? (
        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Composer */}
          <div className="xl:col-span-7 space-y-5">
            {/* Customer & Table Card */}
            <section className="rounded-xl bg-white border border-[#E6DDD0] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-[#231F1A]">
                  1. Customer &amp; Dining Details
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setShowNewCustomer((v) => !v);
                    setNewCustError('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D95D24] hover:text-[#BF4D1A] cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {showNewCustomer ? 'Select Existing' : 'Add New Customer'}
                </button>
              </div>

              {showNewCustomer ? (
                <div className="rounded-lg bg-[#FAF6F0] border border-[#E6DDD0] p-4 space-y-3">
                  <p className="text-xs font-semibold text-[#231F1A]">Quick Add Customer</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={newCustName}
                      onChange={(e) => setNewCustName(e.target.value)}
                      placeholder="Full Name *"
                      className="rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
                    />
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={newCustPhone}
                      onChange={(e) => setNewCustPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder="10-Digit Phone *"
                      className="rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm font-mono text-[#231F1A]"
                    />
                    <input
                      type="email"
                      value={newCustEmail}
                      onChange={(e) => setNewCustEmail(e.target.value)}
                      placeholder="Email Address *"
                      className="rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
                    />
                  </div>
                  {newCustError && <p className="text-xs text-[#B91C1C]">{newCustError}</p>}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewCustomer(false)}
                      className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#E6DDD0] bg-white text-[#231F1A] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleCreateInlineCustomer}
                      className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#1F7A4D] text-white hover:bg-[#17613C] cursor-pointer"
                    >
                      Save &amp; Select
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="ord-cust" className="block text-xs font-medium text-[#574F45] mb-1">
                      Select Customer <span className="text-[#B91C1C]">*</span>
                    </label>
                    <select
                      id="ord-cust"
                      value={selectedCustomerId}
                      onChange={(e) => setSelectedCustomerId(e.target.value)}
                      className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
                    >
                      <option value="">— Choose customer —</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.phone})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="ord-table" className="block text-xs font-medium text-[#574F45] mb-1">
                      Table / Order Type
                    </label>
                    <select
                      id="ord-table"
                      value={selectedTableId}
                      onChange={(e) => setSelectedTableId(e.target.value)}
                      className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
                    >
                      <option value="">Takeaway (No Table)</option>
                      {tables.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.number} · {t.capacity} seats ({t.status})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label htmlFor="ord-status" className="block text-xs font-medium text-[#574F45] mb-1">
                    Order Status
                  </label>
                  <select
                    id="ord-status"
                    value={orderStatus}
                    onChange={(e) => setOrderStatus(e.target.value as OrderStatus)}
                    className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Preparing">Preparing</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ord-pay" className="block text-xs font-medium text-[#574F45] mb-1">
                    Payment Method
                  </label>
                  <select
                    id="ord-pay"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
                  >
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Card">Card</option>
                  </select>
                </div>
              </div>
            </section>

            {/* Add Food Items Card */}
            <section className="rounded-xl bg-white border border-[#E6DDD0] p-5 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#231F1A]">
                2. Add Food Items
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-7">
                  <label htmlFor="ord-food" className="block text-xs font-medium text-[#574F45] mb-1">
                    Available Food Item
                  </label>
                  <select
                    id="ord-food"
                    value={selectedFoodId}
                    onChange={(e) => setSelectedFoodId(e.target.value)}
                    className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
                  >
                    {availableFoods.length === 0 ? (
                      <option value="">No available food items</option>
                    ) : (
                      availableFoods.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} — {formatCurrency(f.price)} ({f.category})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="ord-qty" className="block text-xs font-medium text-[#574F45] mb-1">
                    Qty
                  </label>
                  <input
                    id="ord-qty"
                    type="number"
                    min="1"
                    max="99"
                    value={quantityInput}
                    onChange={(e) => setQuantityInput(e.target.value)}
                    className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm font-mono text-[#231F1A]"
                  />
                </div>

                <div className="sm:col-span-3">
                  <button
                    type="button"
                    onClick={handleAddItemToOrder}
                    disabled={availableFoods.length === 0}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1F7A4D] px-3 py-2 text-sm font-medium text-white hover:bg-[#17613C] disabled:opacity-50 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Add Item
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="ord-notes" className="block text-xs font-medium text-[#574F45] mb-1">
                  Kitchen Notes (optional)
                </label>
                <input
                  id="ord-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Less spicy, extra chutney, pack separately"
                  className="w-full rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
                />
              </div>

              {formError && (
                <p className="rounded-lg bg-[#FEE2E2] px-3 py-2 text-xs font-medium text-[#991B1B]">
                  {formError}
                </p>
              )}
            </section>
          </div>

          {/* Right Order Summary */}
          <aside className="xl:col-span-5 rounded-xl bg-white border border-[#E6DDD0] overflow-hidden xl:sticky xl:top-20">
            <div className="px-5 py-4 border-b border-[#E6DDD0] flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#231F1A]">
                Order Summary
              </h2>
              <span className="font-mono text-xs text-[#6B6257]">
                {cart.reduce((s, i) => s + i.quantity, 0)} item(s)
              </span>
            </div>

            {cart.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <ShoppingBag className="h-8 w-8 text-[#C5BBAE] mx-auto" />
                <p className="mt-3 text-sm font-medium text-[#231F1A]">No items added yet</p>
                <p className="mt-1 text-xs text-[#6B6257]">
                  Select food items on the left and click &quot;Add Item&quot;.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#EFE8DC] max-h-80 overflow-y-auto">
                {cart.map((item) => (
                  <div key={item.foodId} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#231F1A] truncate">{item.foodName}</p>
                      <p className="text-xs font-mono text-[#6B6257]">
                        {formatCurrency(item.price)} × {item.quantity}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="inline-flex items-center rounded-md border border-[#E6DDD0] bg-[#FAF6F0]/60">
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item.foodId, -1)}
                          className="p-1.5 text-[#574F45] hover:text-[#231F1A] cursor-pointer"
                          aria-label={`Decrease quantity of ${item.foodName}`}
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums text-[#231F1A]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQty(item.foodId, 1)}
                          className="p-1.5 text-[#574F45] hover:text-[#231F1A] cursor-pointer"
                          aria-label={`Increase quantity of ${item.foodName}`}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="w-20 text-right font-mono text-sm font-semibold tabular-nums text-[#231F1A]">
                        {formatCurrency(item.total)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCartItem(item.foodId)}
                        className="p-1 text-[#9A9084] hover:text-[#B91C1C] cursor-pointer"
                        aria-label={`Remove ${item.foodName}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="p-5 bg-[#FAF6F0]/70 border-t border-[#E6DDD0] space-y-2.5">
              <div className="flex justify-between text-sm text-[#574F45]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm text-[#574F45]">
                <span>GST ({gstRate}%)</span>
                <span className="font-mono tabular-nums">{formatCurrency(gstAmount)}</span>
              </div>
              <div className="pt-2.5 border-t border-[#E6DDD0] flex justify-between items-baseline">
                <span className="font-display text-base font-semibold text-[#231F1A]">
                  Grand Total
                </span>
                <span className="font-mono text-xl font-semibold tabular-nums text-[#D95D24]">
                  {formatCurrency(grandTotal)}
                </span>
              </div>

              <button
                type="submit"
                className="mt-3 w-full rounded-lg bg-[#D95D24] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#BF4D1A] transition-colors cursor-pointer"
              >
                Place Order ({formatCurrency(grandTotal)})
              </button>
            </div>
          </aside>
        </form>
      ) : (
        /* ORDER HISTORY MODE */
        <div className="space-y-4">
          <div className="rounded-xl bg-white border border-[#E6DDD0] p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-[#7C7266] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order ID, customer, phone, or table..."
                className="w-full rounded-lg border border-[#E6DDD0] bg-[#FAF6F0]/50 pl-9 pr-3 py-2 text-sm text-[#231F1A] focus:bg-white focus:border-[#D95D24]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | OrderStatus)}
              aria-label="Filter orders by status"
              className="rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A] focus:border-[#D95D24]"
            >
              <option value="All">All Order Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Preparing">Preparing</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div className="rounded-xl bg-white border border-[#E6DDD0] overflow-hidden">
            {filteredOrders.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <ClipboardList className="h-8 w-8 text-[#C5BBAE] mx-auto" />
                <p className="mt-3 text-sm font-medium text-[#231F1A]">No orders found</p>
                <p className="mt-1 text-xs text-[#6B6257]">
                  Try changing the status filter or create a new customer order.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6DDD0] bg-[#FAF6F0]/60 text-xs font-medium text-[#6B6257]">
                      <th className="py-3 px-5">Order ID</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Items Ordered</th>
                      <th className="py-3 px-4">Table</th>
                      <th className="py-3 px-4 text-right">Total (₹)</th>
                      <th className="py-3 px-4">Order Status</th>
                      <th className="py-3 px-4">Payment</th>
                      <th className="py-3 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE8DC] text-sm">
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-[#FAF6F0]/50 transition-colors">
                        <td className="py-3 px-5 whitespace-nowrap">
                          <div className="font-mono text-xs font-semibold text-[#231F1A]">
                            {order.id}
                          </div>
                          <div className="text-[11px] text-[#6B6257] mt-0.5">
                            {formatDateTime(order.createdAt)}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-medium text-[#231F1A]">{order.customerName}</div>
                          <div className="font-mono text-[11px] text-[#6B6257]">
                            {order.customerPhone}
                          </div>
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <p className="text-xs text-[#4E463D] truncate" title={order.items.map((i) => `${i.foodName} ×${i.quantity}`).join(', ')}>
                            {order.items.map((i) => `${i.foodName} ×${i.quantity}`).join(', ')}
                          </p>
                          <p className="text-[11px] text-[#6B6257] mt-0.5">
                            {order.items.reduce((s, i) => s + i.quantity, 0)} total unit(s)
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#574F45] whitespace-nowrap">
                          {order.tableLabel || 'Takeaway'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#231F1A] whitespace-nowrap">
                          <div>{formatCurrency(order.grandTotal)}</div>
                          <div className="text-[11px] font-normal text-[#6B6257]">
                            incl. {order.gstRate}% GST
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex flex-col gap-1 items-start">
                            <OrderStatusLabel status={order.status} />
                            <select
                              value={order.status}
                              onChange={(e) =>
                                onUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                              }
                              aria-label={`Change status for order ${order.id}`}
                              className="rounded border border-[#E6DDD0] bg-white px-2 py-0.5 text-[11px] text-[#231F1A] focus:border-[#D95D24]"
                            >
                              <option value="Pending">Pending</option>
                              <option value="Preparing">Preparing</option>
                              <option value="Completed">Completed</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <PaymentStatusLabel status={order.paymentStatus} />
                          <div className="text-[11px] text-[#6B6257] mt-0.5">
                            {order.paymentMethod}
                          </div>
                        </td>
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewBill(order.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E6DDD0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#231F1A] hover:bg-[#F3ECE1] cursor-pointer"
                            >
                              <ReceiptText className="h-3.5 w-3.5 text-[#D95D24]" />
                              Bill
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(order)}
                              className="inline-flex items-center justify-center rounded-md border border-[#F5B7B7] bg-white p-1.5 text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                              aria-label={`Delete order ${order.id}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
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
        </div>
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Order"
        message={
          deleteTarget
            ? `Are you sure you want to delete order ${deleteTarget.id} for ${deleteTarget.customerName}?`
            : ''
        }
        confirmLabel="Delete Order"
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteOrder(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
