export type AvailabilityStatus = 'Available' | 'Unavailable';

export type TableStatus = 'Available' | 'Occupied' | 'Reserved';

export type OrderStatus = 'Pending' | 'Preparing' | 'Completed' | 'Cancelled';

export type PaymentStatus = 'Paid' | 'Unpaid';

export type PaymentMethod = 'Cash' | 'UPI' | 'Card';

export type PageId =
  | 'dashboard'
  | 'food'
  | 'customers'
  | 'tables'
  | 'orders'
  | 'billing'
  | 'reports'
  | 'settings';

export interface FoodItem {
  id: string;
  name: string;
  category: string;
  price: number;
  availability: AvailabilityStatus;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  createdAt: string;
}

export interface RestaurantTable {
  id: string;
  number: string;
  capacity: number;
  section: string;
  status: TableStatus;
}

export interface OrderItem {
  foodId: string;
  foodName: string;
  category: string;
  price: number;
  quantity: number;
  total: number;
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  tableId: string; // '' for Takeaway
  tableLabel: string;
  items: OrderItem[];
  subtotal: number;
  gstRate: number;
  gstAmount: number;
  grandTotal: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  notes?: string;
  createdAt: string; // ISO string
}

export interface RestaurantSettings {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  gstin: string;
  gstRate: number;
  footerNote: string;
}

export interface RestaurantDatabase {
  foods: FoodItem[];
  customers: Customer[];
  tables: RestaurantTable[];
  orders: Order[];
  settings: RestaurantSettings;
}

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}
