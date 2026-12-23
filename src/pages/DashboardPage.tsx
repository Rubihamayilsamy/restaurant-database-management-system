import React, { useMemo } from 'react';
import {
  UtensilsCrossed,
  Users,
  ClipboardList,
  IndianRupee,
  ArrowRight,
  ReceiptText,
} from 'lucide-react';
import { RestaurantDatabase, PageId } from '../types/restaurant';
import { formatCurrency, formatDateTime, isSameLocalDay } from '../utils/format';
import { OrderStatusLabel, TableStatusLabel } from '../components/StatusLabels';

interface DashboardPageProps {
  db: RestaurantDatabase;
  onNavigate: (page: PageId) => void;
  onViewBill: (orderId: string) => void;
  onStartNewOrder: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  db,
  onNavigate,
  onViewBill,
  onStartNewOrder,
}) => {
  const stats = useMemo(() => {
    const today = new Date();
    const availableFoods = db.foods.filter((f) => f.availability === 'Available').length;
    const activeOrders = db.orders.filter(
      (o) => o.status === 'Pending' || o.status === 'Preparing',
    ).length;

    const todayCompletedRevenue = db.orders
      .filter((o) => isSameLocalDay(o.createdAt, today) && o.status !== 'Cancelled')
      .reduce((sum, o) => sum + o.grandTotal, 0);

    const todayOrdersCount = db.orders.filter(
      (o) => isSameLocalDay(o.createdAt, today) && o.status !== 'Cancelled',
    ).length;

    return {
      totalFoods: db.foods.length,
      availableFoods,
      totalCustomers: db.customers.length,
      totalOrders: db.orders.length,
      activeOrders,
      todayRevenue: todayCompletedRevenue,
      todayOrdersCount,
    };
  }, [db]);

  const recentOrders = useMemo(() => {
    return [...db.orders]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 6);
  }, [db.orders]);

  const popularItems = useMemo(() => {
    const map = new Map<
      string,
      { foodId: string; name: string; category: string; qty: number; revenue: number }
    >();

    for (const order of db.orders) {
      if (order.status === 'Cancelled') continue;
      for (const item of order.items) {
        const prev = map.get(item.foodId);
        if (prev) {
          prev.qty += item.quantity;
          prev.revenue += item.total;
        } else {
          map.set(item.foodId, {
            foodId: item.foodId,
            name: item.foodName,
            category: item.category,
            qty: item.quantity,
            revenue: item.total,
          });
        }
      }
    }

    return [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 6);
  }, [db.orders]);

  const maxQty = popularItems[0]?.qty || 1;

  const tableCounts = useMemo(() => {
    return {
      available: db.tables.filter((t) => t.status === 'Available').length,
      occupied: db.tables.filter((t) => t.status === 'Occupied').length,
      reserved: db.tables.filter((t) => t.status === 'Reserved').length,
    };
  }, [db.tables]);

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <section aria-label="Key restaurant metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('food')}
          className="text-left rounded-xl bg-white border border-[#E6DDD0] p-5 hover:border-[#D95D24]/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-[#6B6257]">Total Food Items</span>
            <UtensilsCrossed className="h-4.5 w-4.5 text-[#D95D24]" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold tabular-nums text-[#231F1A]">
            {stats.totalFoods}
          </p>
          <p className="mt-1.5 text-xs text-[#1F7A4D]">
            {stats.availableFoods} available right now
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('customers')}
          className="text-left rounded-xl bg-white border border-[#E6DDD0] p-5 hover:border-[#D95D24]/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-[#6B6257]">Total Customers</span>
            <Users className="h-4.5 w-4.5 text-[#1F7A4D]" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold tabular-nums text-[#231F1A]">
            {stats.totalCustomers}
          </p>
          <p className="mt-1.5 text-xs text-[#6B6257]">Registered customer profiles</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('orders')}
          className="text-left rounded-xl bg-white border border-[#E6DDD0] p-5 hover:border-[#D95D24]/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-[#6B6257]">Total Orders</span>
            <ClipboardList className="h-4.5 w-4.5 text-[#D95D24]" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold tabular-nums text-[#231F1A]">
            {stats.totalOrders}
          </p>
          <p className="mt-1.5 text-xs text-[#B45309]">
            {stats.activeOrders} active (Pending / Preparing)
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="text-left rounded-xl bg-white border border-[#E6DDD0] p-5 hover:border-[#1F7A4D]/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-[#6B6257]">Today&apos;s Revenue</span>
            <IndianRupee className="h-4.5 w-4.5 text-[#1F7A4D]" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold tabular-nums text-[#1F7A4D]">
            {formatCurrency(stats.todayRevenue)}
          </p>
          <p className="mt-1.5 text-xs text-[#6B6257]">
            From {stats.todayOrdersCount} order{stats.todayOrdersCount === 1 ? '' : 's'} today (incl. GST)
          </p>
        </button>
      </section>

      {/* Main Two-Column Content */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Recent Orders */}
        <section className="xl:col-span-8 rounded-xl bg-white border border-[#E6DDD0] overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#E6DDD0]">
            <div>
              <h2 className="font-display text-base font-semibold text-[#231F1A]">Recent Orders</h2>
              <p className="text-xs text-[#6B6257] mt-0.5">Latest customer orders and billing shortcuts</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D95D24] hover:text-[#BF4D1A] whitespace-nowrap cursor-pointer"
            >
              View all orders
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentOrders.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm text-[#6B6257]">No orders recorded yet.</p>
              <button
                type="button"
                onClick={onStartNewOrder}
                className="mt-4 px-4 py-2 text-sm font-medium rounded-lg bg-[#D95D24] text-white hover:bg-[#BF4D1A] cursor-pointer"
              >
                Create First Order
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6DDD0] bg-[#FAF6F0]/60 text-xs font-medium text-[#6B6257]">
                    <th className="py-3 px-5">Order ID</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Table</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Bill</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC] text-sm">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#FAF6F0]/50 transition-colors">
                      <td className="py-3 px-5 font-mono text-xs font-semibold text-[#231F1A] whitespace-nowrap">
                        <div>{order.id}</div>
                        <div className="font-sans font-normal text-[11px] text-[#6B6257] mt-0.5">
                          {formatDateTime(order.createdAt)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#231F1A] whitespace-nowrap">
                        <div className="font-medium">{order.customerName}</div>
                        <div className="text-xs text-[#6B6257]">
                          {order.items.reduce((sum, i) => sum + i.quantity, 0)} item(s)
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#574F45] whitespace-nowrap">
                        {order.tableLabel || 'Takeaway'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-medium tabular-nums text-[#231F1A] whitespace-nowrap">
                        {formatCurrency(order.grandTotal)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <OrderStatusLabel status={order.status} />
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onViewBill(order.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E6DDD0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#231F1A] hover:bg-[#F3ECE1] cursor-pointer"
                        >
                          <ReceiptText className="h-3.5 w-3.5 text-[#D95D24]" />
                          Bill
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Popular Food Items */}
        <section className="xl:col-span-4 rounded-xl bg-white border border-[#E6DDD0] overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#E6DDD0]">
            <div>
              <h2 className="font-display text-base font-semibold text-[#231F1A]">
                Popular Food Items
              </h2>
              <p className="text-xs text-[#6B6257] mt-0.5">Ranked by quantity ordered</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-[#1F7A4D] hover:underline whitespace-nowrap cursor-pointer"
            >
              Reports
            </button>
          </div>

          {popularItems.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-[#6B6257]">
              No sales data yet. Place an order to see popular dishes.
            </div>
          ) : (
            <ul className="divide-y divide-[#EFE8DC]">
              {popularItems.map((item, idx) => (
                <li key={item.foodId} className="px-5 py-3.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#231F1A] truncate">
                        <span className="font-mono text-xs text-[#6B6257] mr-2">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        {item.name}
                      </p>
                      <p className="text-xs text-[#6B6257] mt-0.5 pl-6">
                        {item.category} · {formatCurrency(item.revenue)}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#D95D24] whitespace-nowrap">
                      {item.qty} sold
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-sm bg-[#F3ECE1] overflow-hidden">
                    <div
                      className="h-full rounded-sm bg-[#D95D24] transition-all duration-300"
                      style={{ width: `${Math.max(8, Math.round((item.qty / maxQty) * 100))}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Table Status Strip */}
      <section className="rounded-xl bg-white border border-[#E6DDD0] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#231F1A]">
              Table Status Overview
            </h2>
            <p className="text-xs text-[#6B6257] mt-0.5">
              {tableCounts.available} Available · {tableCounts.occupied} Occupied · {tableCounts.reserved} Reserved
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tables')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D95D24] hover:text-[#BF4D1A] cursor-pointer"
          >
            Manage tables
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {db.tables.length === 0 ? (
          <p className="text-sm text-[#6B6257] py-4">No tables configured yet.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {db.tables.map((table) => (
              <button
                key={table.id}
                type="button"
                onClick={() => onNavigate('tables')}
                className="rounded-lg border border-[#E6DDD0] bg-[#FAF6F0]/50 p-3 text-left hover:border-[#D95D24]/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-display text-sm font-semibold text-[#231F1A] truncate">
                    {table.number}
                  </span>
                </div>
                <p className="text-xs text-[#6B6257] mt-0.5">{table.capacity} seats</p>
                <div className="mt-2">
                  <TableStatusLabel status={table.status} />
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
