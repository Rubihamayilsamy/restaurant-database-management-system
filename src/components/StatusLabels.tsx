import React from 'react';
import { AvailabilityStatus, OrderStatus, PaymentStatus, TableStatus } from '../types/restaurant';

const ORDER_STATUS_STYLE: Record<OrderStatus, string> = {
  Pending: 'text-[#B45309] bg-[#FEF3C7]',
  Preparing: 'text-[#C2410C] bg-[#FDF0E8]',
  Completed: 'text-[#166534] bg-[#EBF5EF]',
  Cancelled: 'text-[#991B1B] bg-[#FEE2E2]',
};

const TABLE_STATUS_STYLE: Record<TableStatus, string> = {
  Available: 'text-[#166534] bg-[#EBF5EF]',
  Occupied: 'text-[#991B1B] bg-[#FEE2E2]',
  Reserved: 'text-[#B45309] bg-[#FEF3C7]',
};

const AVAILABILITY_STYLE: Record<AvailabilityStatus, string> = {
  Available: 'text-[#166534] bg-[#EBF5EF]',
  Unavailable: 'text-[#991B1B] bg-[#FEE2E2]',
};

const PAYMENT_STYLE: Record<PaymentStatus, string> = {
  Paid: 'text-[#166534] bg-[#EBF5EF]',
  Unpaid: 'text-[#B45309] bg-[#FEF3C7]',
};

export const OrderStatusLabel: React.FC<{ status: OrderStatus }> = ({ status }) => (
  <span
    className={`inline-block rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap ${ORDER_STATUS_STYLE[status]}`}
  >
    {status}
  </span>
);

export const TableStatusLabel: React.FC<{ status: TableStatus }> = ({ status }) => (
  <span
    className={`inline-block rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap ${TABLE_STATUS_STYLE[status]}`}
  >
    {status}
  </span>
);

export const AvailabilityLabel: React.FC<{ status: AvailabilityStatus }> = ({ status }) => (
  <span
    className={`inline-block rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap ${AVAILABILITY_STYLE[status]}`}
  >
    {status}
  </span>
);

export const PaymentStatusLabel: React.FC<{ status: PaymentStatus }> = ({ status }) => (
  <span
    className={`inline-block rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap ${PAYMENT_STYLE[status]}`}
  >
    {status}
  </span>
);
