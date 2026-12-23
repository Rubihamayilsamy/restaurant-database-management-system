import React from 'react';
import { Order, RestaurantSettings } from '../types/restaurant';
import { formatCurrencyFixed, formatDateTime } from '../utils/format';
import { getBillNumber } from '../utils/pdfBill';

interface InvoiceDocumentProps {
  order: Order;
  settings: RestaurantSettings;
  isPrintVersion?: boolean;
}

export function calculateOrderGst(order: Order, fallbackGstRate: number) {
  const subtotal = order.items.reduce((sum, item) => sum + item.total, 0);
  const rate = typeof order.gstRate === 'number' ? order.gstRate : fallbackGstRate || 5;
  const gstTotal = Number(((subtotal * rate) / 100).toFixed(2));
  const cgst = Number((gstTotal / 2).toFixed(2));
  const sgst = Number((gstTotal - cgst).toFixed(2));
  const grandTotal = Number((subtotal + gstTotal).toFixed(2));
  return { subtotal, cgst, sgst, gstTotal, grandTotal, rate };
}

export const InvoiceDocument: React.FC<InvoiceDocumentProps> = ({
  order,
  settings,
  isPrintVersion = false,
}) => {
  const gst = calculateOrderGst(order, settings.gstRate);
  const billNumber = getBillNumber(order.id);

  return (
    <article
      className={
        isPrintVersion
          ? 'bg-white text-[#1A1A1A] p-8 w-full font-sans'
          : 'rounded-xl bg-white border border-[#E6DDD0] p-6 sm:p-10 text-[#231F1A]'
      }
    >
      {/* Restaurant & Invoice Header */}
      <div
        className={`flex ${
          isPrintVersion ? 'flex-row items-start' : 'flex-col sm:flex-row sm:items-start'
        } justify-between gap-4 pb-6 border-b-2 border-[#231F1A]`}
      >
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#231F1A]">
            Restaurant Management System
          </h1>
          {settings.name && settings.name.toLowerCase() !== 'restaurant management system' && (
            <p className="text-sm font-medium text-[#574F45] mt-0.5">{settings.name}</p>
          )}
          <p className="text-xs text-[#4E463D] mt-2">{settings.address}</p>
          <p className="text-xs text-[#4E463D] mt-0.5">
            Phone: {settings.phone}
            {settings.email ? ` · Email: ${settings.email}` : ''}
          </p>
          {settings.gstin && (
            <p className="font-mono text-xs text-[#4E463D] mt-1">GSTIN: {settings.gstin}</p>
          )}
        </div>

        <div className={`${isPrintVersion ? 'text-right' : 'sm:text-right'} shrink-0`}>
          <p className="font-display text-sm font-bold tracking-wider text-[#D95D24]">
            TAX INVOICE
          </p>
          <p className="text-xs text-[#574F45] mt-2">
            Bill No:{' '}
            <span className="font-mono font-semibold text-[#231F1A]">{billNumber}</span>
          </p>
          <p className="text-xs text-[#574F45] mt-0.5">
            Order ID:{' '}
            <span className="font-mono font-semibold text-[#231F1A]">{order.id}</span>
          </p>
          <p className="text-xs text-[#574F45] mt-0.5">
            Date: {formatDateTime(order.createdAt)}
          </p>
        </div>
      </div>

      {/* Customer & Payment Metadata */}
      <div className="grid grid-cols-2 gap-6 py-5 border-b border-[#D8CEBF] text-sm">
        <div>
          <p className="text-xs font-semibold text-[#6B6257] mb-1">Customer Details</p>
          <p className="font-semibold text-[#231F1A]">{order.customerName}</p>
          <p className="font-mono text-xs text-[#4E463D] mt-0.5">
            Phone: {order.customerPhone}
          </p>
          {order.customerEmail && (
            <p className="text-xs text-[#4E463D] mt-0.5">{order.customerEmail}</p>
          )}
        </div>

        <div className="text-right space-y-1 text-xs">
          <p className="text-[#574F45]">
            Table / Type:{' '}
            <span className="font-semibold text-[#231F1A]">
              {order.tableLabel || 'Takeaway'}
            </span>
          </p>
          <p className="text-[#574F45]">
            Order Status:{' '}
            <span className="font-semibold text-[#231F1A]">{order.status}</span>
          </p>
          <p className="text-[#574F45]">
            Payment Mode:{' '}
            <span className="font-semibold text-[#231F1A]">{order.paymentMethod}</span>
          </p>
          <p className="text-[#574F45]">
            Payment Status:{' '}
            <span
              className={`font-bold ${
                order.paymentStatus === 'Paid' ? 'text-[#166534]' : 'text-[#B45309]'
              }`}
            >
              {order.paymentStatus}
            </span>
          </p>
        </div>
      </div>

      {/* Itemized Food Table */}
      <div className="py-5">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b-2 border-[#D8CEBF] text-xs font-semibold text-[#4E463D]">
              <th className="py-2.5 pr-2 w-10">#</th>
              <th className="py-2.5 px-2">Food Item</th>
              <th className="py-2.5 px-2 text-right w-16">Qty</th>
              <th className="py-2.5 px-2 text-right w-28">Unit Price (₹)</th>
              <th className="py-2.5 pl-2 text-right w-32">Item Total (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6DDD0] text-sm">
            {order.items.map((item, idx) => (
              <tr key={`${item.foodId}-${idx}`}>
                <td className="py-3 pr-2 font-mono text-xs text-[#6B6257]">{idx + 1}</td>
                <td className="py-3 px-2">
                  <div className="font-medium text-[#231F1A]">{item.foodName}</div>
                  <div className="text-xs text-[#6B6257]">{item.category}</div>
                </td>
                <td className="py-3 px-2 text-right font-mono tabular-nums text-[#231F1A]">
                  {item.quantity}
                </td>
                <td className="py-3 px-2 text-right font-mono tabular-nums text-[#4E463D]">
                  {formatCurrencyFixed(item.price)}
                </td>
                <td className="py-3 pl-2 text-right font-mono font-medium tabular-nums text-[#231F1A]">
                  {formatCurrencyFixed(item.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Subtotal & GST Totals */}
      <div
        className={`pt-4 border-t border-[#D8CEBF] flex ${
          isPrintVersion ? 'flex-row items-start' : 'flex-col sm:flex-row'
        } justify-between gap-6`}
      >
        <div className="text-xs text-[#574F45] max-w-xs space-y-1.5">
          {order.notes && (
            <p className="text-[#231F1A]">
              <span className="font-semibold">Notes:</span> {order.notes}
            </p>
          )}
          <p>All amounts are listed in Indian Rupees (₹).</p>
          <p>
            GST ({gst.rate}%) comprises CGST ({gst.rate / 2}%) and SGST ({gst.rate / 2}%).
          </p>
        </div>

        <div className="w-full sm:w-72 space-y-2 text-sm">
          <div className="flex justify-between text-[#4E463D]">
            <span>Subtotal</span>
            <span className="font-mono tabular-nums">{formatCurrencyFixed(gst.subtotal)}</span>
          </div>
          <div className="flex justify-between text-[#4E463D]">
            <span>CGST ({gst.rate / 2}%)</span>
            <span className="font-mono tabular-nums">{formatCurrencyFixed(gst.cgst)}</span>
          </div>
          <div className="flex justify-between text-[#4E463D]">
            <span>SGST ({gst.rate / 2}%)</span>
            <span className="font-mono tabular-nums">{formatCurrencyFixed(gst.sgst)}</span>
          </div>
          <div className="flex justify-between font-medium text-[#231F1A] pt-1 border-t border-[#E6DDD0]">
            <span>Total GST ({gst.rate}%)</span>
            <span className="font-mono tabular-nums">{formatCurrencyFixed(gst.gstTotal)}</span>
          </div>
          <div className="flex justify-between items-baseline pt-3 border-t-2 border-[#231F1A]">
            <span className="font-display text-base font-bold text-[#231F1A]">
              Grand Total
            </span>
            <span className="font-mono text-xl font-bold tabular-nums text-[#D95D24]">
              {formatCurrencyFixed(gst.grandTotal)}
            </span>
          </div>
        </div>
      </div>

      {/* Footer Thank You Note */}
      <div className="mt-10 pt-5 border-t border-[#E6DDD0] text-center text-xs text-[#574F45]">
        <p className="font-display text-sm font-semibold text-[#231F1A]">
          Thank You for Visiting Us!
        </p>
        <p className="mt-1">Computer-generated tax invoice · {settings.name}</p>
      </div>
    </article>
  );
};
