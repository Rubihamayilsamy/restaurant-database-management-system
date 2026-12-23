import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, Search, CheckCircle2, ReceiptText, Eye, Download } from 'lucide-react';
import { Order, PaymentMethod, PaymentStatus, RestaurantSettings } from '../types/restaurant';
import { formatCurrencyFixed, formatDateTime } from '../utils/format';
import { downloadBillPdf, getBillNumber } from '../utils/pdfBill';
import { PaymentStatusLabel } from '../components/StatusLabels';
import { InvoiceDocument } from '../components/InvoiceDocument';
import { Modal } from '../components/Modal';

interface BillingPageProps {
  orders: Order[];
  settings: RestaurantSettings;
  selectedOrderId: string;
  onSelectOrderId: (orderId: string) => void;
  onUpdatePayment: (orderId: string, paymentStatus: PaymentStatus, paymentMethod: PaymentMethod) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const BillingPage: React.FC<BillingPageProps> = ({
  orders,
  settings,
  selectedOrderId,
  onSelectOrderId,
  onUpdatePayment,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const sortedOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...orders]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .filter((o) => {
        if (!q) return true;
        return (
          o.id.toLowerCase().includes(q) ||
          getBillNumber(o.id).toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.includes(q)
        );
      });
  }, [orders, search]);

  const activeOrder = useMemo(() => {
    return orders.find((o) => o.id === selectedOrderId) || sortedOrders[0] || null;
  }, [orders, selectedOrderId, sortedOrders]);

  const printRoot =
    typeof document !== 'undefined' ? document.getElementById('print-invoice-root') : null;

  const handlePrint = () => {
    if (!activeOrder) {
      onNotify('error', 'Select an order before printing a bill.');
      return;
    }
    if (!activeOrder.items || activeOrder.items.length === 0) {
      onNotify('error', 'This order has no food items to print.');
      return;
    }

    const billNumber = getBillNumber(activeOrder.id);
    const previousTitle = document.title;
    document.title = `Restaurant_Bill_${billNumber}`;

    window.setTimeout(() => {
      window.print();
      window.setTimeout(() => {
        document.title = previousTitle;
      }, 300);
    }, 80);
  };

  const handleDownloadPdf = () => {
    if (!activeOrder) {
      onNotify('error', 'Please select an order before downloading a PDF bill.');
      return;
    }
    if (!activeOrder.items || activeOrder.items.length === 0) {
      onNotify('error', 'Cannot generate PDF: this order contains no food items.');
      return;
    }

    setDownloading(true);
    try {
      const filename = downloadBillPdf(activeOrder, settings);
      onNotify('success', `Downloaded ${filename}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate PDF invoice. Please try again.';
      onNotify('error', message);
    } finally {
      setDownloading(false);
    }
  };

  const togglePaid = () => {
    if (!activeOrder) return;
    const nextStatus: PaymentStatus = activeOrder.paymentStatus === 'Paid' ? 'Unpaid' : 'Paid';
    onUpdatePayment(activeOrder.id, nextStatus, activeOrder.paymentMethod);
    onNotify(
      'success',
      nextStatus === 'Paid'
        ? `Bill ${getBillNumber(activeOrder.id)} marked as Paid.`
        : `Bill ${getBillNumber(activeOrder.id)} marked as Unpaid.`,
    );
  };

  return (
    <>
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Order Selector */}
        <aside className="xl:col-span-4 rounded-xl bg-white border border-[#E6DDD0] overflow-hidden">
          <div className="p-4 border-b border-[#E6DDD0] space-y-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#231F1A]">
                Select Order to Bill
              </h2>
              <p className="text-xs text-[#6B6257] mt-0.5">
                Choose an order to preview, print, or download as PDF
              </p>
            </div>
            <div className="relative">
              <Search className="h-4 w-4 text-[#7C7266] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search bill no., order ID, customer..."
                className="w-full rounded-lg border border-[#E6DDD0] bg-[#FAF6F0]/50 pl-9 pr-3 py-2 text-sm text-[#231F1A] focus:bg-white focus:border-[#D95D24]"
              />
            </div>
          </div>

          {sortedOrders.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#6B6257]">
              No orders available for billing.
            </div>
          ) : (
            <ul className="divide-y divide-[#EFE8DC] max-h-[560px] overflow-y-auto">
              {sortedOrders.map((order) => {
                const isSelected = activeOrder?.id === order.id;
                return (
                  <li key={order.id}>
                    <button
                      type="button"
                      onClick={() => onSelectOrderId(order.id)}
                      className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                        isSelected ? 'bg-[#FDF0E8]' : 'hover:bg-[#FAF6F0]/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[#231F1A]">
                          {getBillNumber(order.id)} · {order.id}
                        </span>
                        <span className="font-mono text-xs font-semibold tabular-nums text-[#D95D24]">
                          {formatCurrencyFixed(order.grandTotal)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-[#231F1A] truncate">
                          {order.customerName}
                        </span>
                        <PaymentStatusLabel status={order.paymentStatus} />
                      </div>
                      <p className="mt-1 text-[11px] text-[#6B6257]">
                        {order.tableLabel || 'Takeaway'} · {formatDateTime(order.createdAt)}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        {/* Right Invoice Workspace */}
        <section className="xl:col-span-8 space-y-4">
          {!activeOrder ? (
            <div className="rounded-xl bg-white border border-[#E6DDD0] p-12 text-center">
              <ReceiptText className="h-9 w-9 text-[#C5BBAE] mx-auto" />
              <p className="mt-3 text-sm font-medium text-[#231F1A]">No order selected</p>
              <p className="mt-1 text-xs text-[#6B6257]">
                Create an order first in Order Management to generate a GST bill.
              </p>
            </div>
          ) : (
            <>
              {/* Billing Controls Toolbar */}
              <div className="rounded-xl bg-white border border-[#E6DDD0] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      value={activeOrder.paymentMethod}
                      onChange={(e) =>
                        onUpdatePayment(
                          activeOrder.id,
                          activeOrder.paymentStatus,
                          e.target.value as PaymentMethod,
                        )
                      }
                      aria-label="Payment method"
                      className="rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm text-[#231F1A]"
                    >
                      <option value="Cash">Payment: Cash</option>
                      <option value="UPI">Payment: UPI</option>
                      <option value="Card">Payment: Card</option>
                    </select>

                    <button
                      type="button"
                      onClick={togglePaid}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        activeOrder.paymentStatus === 'Paid'
                          ? 'bg-[#EBF5EF] text-[#166534] border border-[#B7DBC7] hover:bg-[#DCF0E4]'
                          : 'bg-[#1F7A4D] text-white hover:bg-[#17613C]'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {activeOrder.paymentStatus === 'Paid' ? 'Paid' : 'Mark as Paid'}
                    </button>
                  </div>

                  <span className="font-mono text-xs text-[#6B6257]">
                    File: Restaurant_Bill_{getBillNumber(activeOrder.id)}.pdf
                  </span>
                </div>

                {/* Three Required Action Buttons */}
                <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#EFE8DC]">
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(true)}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E6DDD0] bg-white px-4 py-2 text-sm font-semibold text-[#231F1A] hover:bg-[#F3ECE1] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Eye className="h-4 w-4 text-[#1F7A4D]" />
                    Preview Bill
                  </button>

                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E6DDD0] bg-[#FAF6F0] px-4 py-2 text-sm font-semibold text-[#231F1A] hover:bg-[#F3ECE1] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="h-4 w-4 text-[#D95D24]" />
                    Print Bill
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={downloading}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#D95D24] px-4 py-2 text-sm font-semibold text-white hover:bg-[#BF4D1A] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    {downloading ? 'Generating PDF...' : 'Download Bill (PDF)'}
                  </button>
                </div>
              </div>

              {/* Inline Invoice Display */}
              <InvoiceDocument order={activeOrder} settings={settings} />
            </>
          )}
        </section>
      </div>

      {/* Preview Bill Modal */}
      {activeOrder && (
        <Modal
          open={previewOpen}
          title={`Invoice Preview — ${getBillNumber(activeOrder.id)}`}
          onClose={() => setPreviewOpen(false)}
          maxWidthClass="max-w-3xl"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#FAF6F0] border border-[#E6DDD0] px-4 py-3 text-xs text-[#574F45]">
              <span>Verify the invoice details below before printing or downloading.</span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DDD0] bg-white px-3.5 py-2 text-xs font-semibold text-[#231F1A] hover:bg-[#F3ECE1] whitespace-nowrap cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5 text-[#D95D24]" />
                  Print Bill
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={downloading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#D95D24] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#BF4D1A] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Bill (PDF)
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-[#D8CEBF] overflow-hidden bg-white">
              <InvoiceDocument order={activeOrder} settings={settings} isPrintVersion />
            </div>

            <div className="flex justify-end pt-2 border-t border-[#EFE8DC]">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-[#E6DDD0] bg-white text-[#231F1A] hover:bg-[#F3ECE1] cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Top-level A4 print portal rendered outside #root */}
      {activeOrder &&
        printRoot &&
        createPortal(
          <InvoiceDocument order={activeOrder} settings={settings} isPrintVersion />,
          printRoot,
        )}
    </>
  );
};
