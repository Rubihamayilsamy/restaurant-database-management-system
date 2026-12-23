import React, { useMemo } from 'react';
import { Download, IndianRupee, ShoppingBag, CheckCircle, XCircle } from 'lucide-react';
import { Order } from '../types/restaurant';
import { downloadTextFile, formatCurrency, isSameLocalDay } from '../utils/format';

interface ReportsPageProps {
  orders: Order[];
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({ orders, onNotify }) => {
  const summary = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'Cancelled');
    const completed = orders.filter((o) => o.status === 'Completed');
    const cancelled = orders.filter((o) => o.status === 'Cancelled');
    const pending = orders.filter((o) => o.status === 'Pending');
    const preparing = orders.filter((o) => o.status === 'Preparing');

    const totalSales = validOrders.reduce((sum, o) => sum + o.grandTotal, 0);
    const totalGst = validOrders.reduce((sum, o) => sum + o.gstAmount, 0);
    const avgOrder = validOrders.length > 0 ? totalSales / validOrders.length : 0;

    return {
      totalOrders: orders.length,
      validCount: validOrders.length,
      completedCount: completed.length,
      cancelledCount: cancelled.length,
      pendingCount: pending.length,
      preparingCount: preparing.length,
      totalSales,
      totalGst,
      avgOrder,
    };
  }, [orders]);

  // Last 7 days sales series
  const dailySales = useMemo(() => {
    const days: Array<{ label: string; fullDate: string; sales: number; count: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);

      const dayOrders = orders.filter(
        (o) => o.status !== 'Cancelled' && isSameLocalDay(o.createdAt, d),
      );
      const sales = dayOrders.reduce((sum, o) => sum + o.grandTotal, 0);
      days.push({
        label: i === 0 ? 'Today' : d.toLocaleDateString('en-IN', { weekday: 'short' }),
        fullDate: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        sales: Number(sales.toFixed(2)),
        count: dayOrders.length,
      });
    }
    return days;
  }, [orders]);

  const maxDailySales = Math.max(...dailySales.map((d) => d.sales), 1);

  // Popular food items
  const popularFoods = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; category: string; qty: number; revenue: number }
    >();
    let totalUnits = 0;

    for (const order of orders) {
      if (order.status === 'Cancelled') continue;
      for (const item of order.items) {
        totalUnits += item.quantity;
        const prev = map.get(item.foodId);
        if (prev) {
          prev.qty += item.quantity;
          prev.revenue += item.total;
        } else {
          map.set(item.foodId, {
            id: item.foodId,
            name: item.foodName,
            category: item.category,
            qty: item.quantity,
            revenue: item.total,
          });
        }
      }
    }

    return {
      items: [...map.values()].sort((a, b) => b.qty - a.qty).slice(0, 8),
      totalUnits: totalUnits || 1,
    };
  }, [orders]);

  // Category breakdown
  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { category: string; qty: number; revenue: number }>();
    for (const order of orders) {
      if (order.status === 'Cancelled') continue;
      for (const item of order.items) {
        const prev = map.get(item.category);
        if (prev) {
          prev.qty += item.quantity;
          prev.revenue += item.total;
        } else {
          map.set(item.category, {
            category: item.category,
            qty: item.quantity,
            revenue: item.total,
          });
        }
      }
    }
    return [...map.values()].sort((a, b) => b.revenue - a.revenue);
  }, [orders]);

  const statusRows = [
    { label: 'Completed', count: summary.completedCount, color: '#1F7A4D' },
    { label: 'Preparing', count: summary.preparingCount, color: '#D95D24' },
    { label: 'Pending', count: summary.pendingCount, color: '#D97706' },
    { label: 'Cancelled', count: summary.cancelledCount, color: '#B91C1C' },
  ];

  const handleExportCsv = () => {
    if (orders.length === 0) {
      onNotify('info', 'No orders to export.');
      return;
    }
    const headers = [
      'Order ID',
      'Date',
      'Customer',
      'Phone',
      'Table',
      'Subtotal (INR)',
      'GST (INR)',
      'Grand Total (INR)',
      'Status',
      'Payment Status',
      'Payment Method',
    ];
    const rows = orders.map((o) => [
      o.id,
      new Date(o.createdAt).toLocaleString('en-IN'),
      `"${o.customerName.replace(/"/g, '""')}"`,
      o.customerPhone,
      `"${o.tableLabel}"`,
      o.subtotal.toFixed(2),
      o.gstAmount.toFixed(2),
      o.grandTotal.toFixed(2),
      o.status,
      o.paymentStatus,
      o.paymentMethod,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    downloadTextFile('restaurant-sales-report.csv', csv, 'text/csv;charset=utf-8;');
    onNotify('success', 'Sales report exported as CSV.');
  };

  return (
    <div className="space-y-6">
      {/* Header Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#6B6257]">
          Live summary calculated from all orders stored in your browser.
        </p>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg border border-[#E6DDD0] bg-white px-4 py-2 text-sm font-medium text-[#231F1A] hover:bg-[#F3ECE1] transition-colors cursor-pointer"
        >
          <Download className="h-4 w-4 text-[#D95D24]" />
          Export CSV Report
        </button>
      </div>

      {/* KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-[#E6DDD0] p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#6B6257]">Total Sales</span>
            <IndianRupee className="h-4.5 w-4.5 text-[#1F7A4D]" />
          </div>
          <p className="mt-3 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#1F7A4D]">
            {formatCurrency(summary.totalSales)}
          </p>
          <p className="mt-1.5 text-xs text-[#6B6257]">
            Includes {formatCurrency(summary.totalGst)} GST collected
          </p>
        </div>

        <div className="rounded-xl bg-white border border-[#E6DDD0] p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#6B6257]">Total Orders</span>
            <ShoppingBag className="h-4.5 w-4.5 text-[#D95D24]" />
          </div>
          <p className="mt-3 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#231F1A]">
            {summary.totalOrders}
          </p>
          <p className="mt-1.5 text-xs text-[#6B6257]">
            Avg order value: <span className="font-mono">{formatCurrency(summary.avgOrder)}</span>
          </p>
        </div>

        <div className="rounded-xl bg-white border border-[#E6DDD0] p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#6B6257]">Completed Orders</span>
            <CheckCircle className="h-4.5 w-4.5 text-[#1F7A4D]" />
          </div>
          <p className="mt-3 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#231F1A]">
            {summary.completedCount}
          </p>
          <p className="mt-1.5 text-xs text-[#6B6257]">
            {summary.totalOrders > 0
              ? `${Math.round((summary.completedCount / summary.totalOrders) * 100)}% completion rate`
              : 'No orders yet'}
          </p>
        </div>

        <div className="rounded-xl bg-white border border-[#E6DDD0] p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#6B6257]">Cancelled Orders</span>
            <XCircle className="h-4.5 w-4.5 text-[#B91C1C]" />
          </div>
          <p className="mt-3 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#B91C1C]">
            {summary.cancelledCount}
          </p>
          <p className="mt-1.5 text-xs text-[#6B6257]">
            {summary.pendingCount + summary.preparingCount} currently active
          </p>
        </div>
      </section>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Daily Sales Bar Chart */}
        <section className="xl:col-span-8 rounded-xl bg-white border border-[#E6DDD0] p-5 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-base font-semibold text-[#231F1A]">
                Daily Sales (Last 7 Days)
              </h2>
              <p className="text-xs text-[#6B6257] mt-0.5">
                Excludes cancelled orders · All amounts in ₹
              </p>
            </div>
          </div>

          <div className="flex-1 flex items-end gap-2 sm:gap-4 h-60 pt-6 border-b border-[#E6DDD0]">
            {dailySales.map((day) => {
              const heightPct = day.sales > 0 ? Math.max(8, Math.round((day.sales / maxDailySales) * 100)) : 2;
              return (
                <div
                  key={day.fullDate}
                  className="flex-1 h-full flex flex-col items-center justify-end group"
                  title={`${day.fullDate}: ${formatCurrency(day.sales)} (${day.count} order${day.count === 1 ? '' : 's'})`}
                >
                  <span className="mb-1.5 font-mono text-[10px] sm:text-xs font-medium tabular-nums text-[#574F45] text-center truncate w-full">
                    {day.sales > 0 ? `₹${Math.round(day.sales)}` : '₹0'}
                  </span>
                  <div
                    className={`w-full max-w-[54px] rounded-t-md transition-all duration-200 ${
                      day.label === 'Today'
                        ? 'bg-[#D95D24]'
                        : day.sales > 0
                          ? 'bg-[#E58D63] group-hover:bg-[#D95D24]'
                          : 'bg-[#EFE8DC]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex gap-2 sm:gap-4 pt-2.5">
            {dailySales.map((day) => (
              <div key={day.fullDate} className="flex-1 text-center">
                <p
                  className={`text-xs font-medium ${
                    day.label === 'Today' ? 'text-[#D95D24]' : 'text-[#231F1A]'
                  }`}
                >
                  {day.label}
                </p>
                <p className="text-[11px] text-[#6B6257]">{day.fullDate}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Order Status Breakdown */}
        <section className="xl:col-span-4 rounded-xl bg-white border border-[#E6DDD0] p-5 flex flex-col">
          <h2 className="font-display text-base font-semibold text-[#231F1A]">
            Order Status Breakdown
          </h2>
          <p className="text-xs text-[#6B6257] mt-0.5 mb-5">
            Distribution of all {summary.totalOrders} orders
          </p>

          {/* Stacked Bar */}
          <div className="h-3.5 w-full rounded-md overflow-hidden flex bg-[#F3ECE1] mb-6">
            {summary.totalOrders > 0 &&
              statusRows.map((row) =>
                row.count > 0 ? (
                  <div
                    key={row.label}
                    style={{
                      width: `${(row.count / summary.totalOrders) * 100}%`,
                      backgroundColor: row.color,
                    }}
                    title={`${row.label}: ${row.count}`}
                  />
                ) : null,
              )}
          </div>

          <div className="space-y-4 flex-1">
            {statusRows.map((row) => {
              const pct =
                summary.totalOrders > 0
                  ? Math.round((row.count / summary.totalOrders) * 100)
                  : 0;
              return (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#231F1A]">{row.label}</span>
                    <span className="font-mono text-xs tabular-nums text-[#574F45]">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full rounded-sm bg-[#F3ECE1] overflow-hidden">
                    <div
                      className="h-full rounded-sm"
                      style={{ width: `${pct}%`, backgroundColor: row.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Tables */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Popular Foods Table */}
        <section className="xl:col-span-7 rounded-xl bg-white border border-[#E6DDD0] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E6DDD0]">
            <h2 className="font-display text-base font-semibold text-[#231F1A]">
              Most Popular Food Items
            </h2>
            <p className="text-xs text-[#6B6257] mt-0.5">Top dishes by quantity sold</p>
          </div>
          {popularFoods.items.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#6B6257]">No sales data available yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6DDD0] bg-[#FAF6F0]/60 text-xs font-medium text-[#6B6257]">
                    <th className="py-3 px-5">Food Item</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Qty Sold</th>
                    <th className="py-3 px-4 text-right">Revenue (₹)</th>
                    <th className="py-3 px-5 text-right">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC] text-sm">
                  {popularFoods.items.map((item) => {
                    const share = Math.round((item.qty / popularFoods.totalUnits) * 100);
                    return (
                      <tr key={item.id} className="hover:bg-[#FAF6F0]/50">
                        <td className="py-3 px-5 font-medium text-[#231F1A] whitespace-nowrap">
                          {item.name}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#6B6257] whitespace-nowrap">
                          {item.category}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-[#231F1A] whitespace-nowrap">
                          {item.qty}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-[#1F7A4D] whitespace-nowrap">
                          {formatCurrency(item.revenue)}
                        </td>
                        <td className="py-3 px-5 text-right font-mono text-xs tabular-nums text-[#6B6257] whitespace-nowrap">
                          {share}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Category Breakdown */}
        <section className="xl:col-span-5 rounded-xl bg-white border border-[#E6DDD0] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E6DDD0]">
            <h2 className="font-display text-base font-semibold text-[#231F1A]">
              Sales by Category
            </h2>
            <p className="text-xs text-[#6B6257] mt-0.5">Item revenue before GST</p>
          </div>
          {categoryBreakdown.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#6B6257]">No category sales yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6DDD0] bg-[#FAF6F0]/60 text-xs font-medium text-[#6B6257]">
                    <th className="py-3 px-5">Category</th>
                    <th className="py-3 px-4 text-right">Qty</th>
                    <th className="py-3 px-5 text-right">Revenue (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC] text-sm">
                  {categoryBreakdown.map((cat) => (
                    <tr key={cat.category} className="hover:bg-[#FAF6F0]/50">
                      <td className="py-3 px-5 font-medium text-[#231F1A] whitespace-nowrap">
                        {cat.category}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#574F45] whitespace-nowrap">
                        {cat.qty}
                      </td>
                      <td className="py-3 px-5 text-right font-mono font-medium tabular-nums text-[#1F7A4D] whitespace-nowrap">
                        {formatCurrency(cat.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
