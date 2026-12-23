import { RestaurantDatabase, Order, OrderItem, FoodItem } from '../types/restaurant';

export const FOOD_CATEGORIES = [
  'Rice & Biryani',
  'Starters',
  'South Indian',
  'Curries',
  'Breads',
  'Beverages',
  'Desserts',
] as const;

export const TABLE_SECTIONS = [
  'Main Hall',
  'Window Side',
  'Family Room',
  'Outdoor Patio',
] as const;

function daysAgoIso(daysAgo: number, hour: number, minute: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function buildOrderItems(
  foods: FoodItem[],
  picks: Array<{ foodId: string; quantity: number }>,
): OrderItem[] {
  return picks
    .map(({ foodId, quantity }) => {
      const food = foods.find((f) => f.id === foodId);
      if (!food) return null;
      return {
        foodId: food.id,
        foodName: food.name,
        category: food.category,
        price: food.price,
        quantity,
        total: food.price * quantity,
      };
    })
    .filter((item): item is OrderItem => item !== null);
}

function buildSampleOrder(
  id: string,
  foods: FoodItem[],
  customer: { id: string; name: string; phone: string; email: string },
  tableId: string,
  tableLabel: string,
  picks: Array<{ foodId: string; quantity: number }>,
  status: Order['status'],
  paymentStatus: Order['paymentStatus'],
  paymentMethod: Order['paymentMethod'],
  createdAt: string,
  notes = '',
): Order {
  const items = buildOrderItems(foods, picks);
  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const gstRate = 5;
  const gstAmount = Number(((subtotal * gstRate) / 100).toFixed(2));
  const grandTotal = Number((subtotal + gstAmount).toFixed(2));
  return {
    id,
    customerId: customer.id,
    customerName: customer.name,
    customerPhone: customer.phone,
    customerEmail: customer.email,
    tableId,
    tableLabel,
    items,
    subtotal,
    gstRate,
    gstAmount,
    grandTotal,
    status,
    paymentStatus,
    paymentMethod,
    notes,
    createdAt,
  };
}

export function createSampleDatabase(): RestaurantDatabase {
  const foods: FoodItem[] = [
    { id: 'F001', name: 'Chicken Biryani', category: 'Rice & Biryani', price: 220, availability: 'Available' },
    { id: 'F002', name: 'Veg Fried Rice', category: 'Rice & Biryani', price: 160, availability: 'Available' },
    { id: 'F003', name: 'Chicken 65', category: 'Starters', price: 180, availability: 'Available' },
    { id: 'F004', name: 'Masala Dosa', category: 'South Indian', price: 90, availability: 'Available' },
    { id: 'F005', name: 'Paneer Butter Masala', category: 'Curries', price: 210, availability: 'Available' },
    { id: 'F006', name: 'Idli', category: 'South Indian', price: 50, availability: 'Available' },
    { id: 'F007', name: 'Parotta', category: 'Breads', price: 40, availability: 'Available' },
    { id: 'F008', name: 'Fresh Lime Juice', category: 'Beverages', price: 45, availability: 'Available' },
    { id: 'F009', name: 'Mutton Pepper Fry', category: 'Starters', price: 270, availability: 'Available' },
    { id: 'F010', name: 'Filter Coffee', category: 'Beverages', price: 35, availability: 'Unavailable' },
    { id: 'F011', name: 'Gulab Jamun', category: 'Desserts', price: 75, availability: 'Available' },
    { id: 'F012', name: 'Butter Naan', category: 'Breads', price: 55, availability: 'Available' },
  ];

  const customers = [
    { id: 'C001', name: 'Arun Kumar', phone: '9840123456', email: 'arun.kumar@example.com', createdAt: daysAgoIso(12, 11, 20) },
    { id: 'C002', name: 'Priya Nair', phone: '9789456123', email: 'priya.nair@example.com', createdAt: daysAgoIso(10, 14, 10) },
    { id: 'C003', name: 'Karthik Raj', phone: '9443210987', email: 'karthik.raj@example.com', createdAt: daysAgoIso(8, 19, 30) },
    { id: 'C004', name: 'Divya Lakshmi', phone: '9003112233', email: 'divya.l@example.com', createdAt: daysAgoIso(5, 13, 15) },
    { id: 'C005', name: 'Vikram Menon', phone: '9876543210', email: 'vikram.menon@example.com', createdAt: daysAgoIso(3, 20, 5) },
    { id: 'C006', name: 'Meera Sundaram', phone: '9600554433', email: 'meera.s@example.com', createdAt: daysAgoIso(1, 12, 45) },
  ];

  const tables = [
    { id: 'T01', number: 'Table 1', capacity: 2, section: 'Window Side', status: 'Available' as const },
    { id: 'T02', number: 'Table 2', capacity: 4, section: 'Main Hall', status: 'Occupied' as const },
    { id: 'T03', number: 'Table 3', capacity: 4, section: 'Main Hall', status: 'Available' as const },
    { id: 'T04', number: 'Table 4', capacity: 6, section: 'Family Room', status: 'Reserved' as const },
    { id: 'T05', number: 'Table 5', capacity: 4, section: 'Window Side', status: 'Occupied' as const },
    { id: 'T06', number: 'Table 6', capacity: 2, section: 'Outdoor Patio', status: 'Available' as const },
    { id: 'T07', number: 'Table 7', capacity: 8, section: 'Family Room', status: 'Available' as const },
    { id: 'T08', number: 'Table 8', capacity: 4, section: 'Outdoor Patio', status: 'Reserved' as const },
  ];

  const orders: Order[] = [
    buildSampleOrder(
      'ORD-1001',
      foods,
      customers[0],
      'T02',
      'Table 2',
      [
        { foodId: 'F001', quantity: 2 },
        { foodId: 'F003', quantity: 1 },
        { foodId: 'F008', quantity: 2 },
      ],
      'Preparing',
      'Unpaid',
      'UPI',
      daysAgoIso(0, 12, 40),
      'Less spicy biryani please.',
    ),
    buildSampleOrder(
      'ORD-1002',
      foods,
      customers[1],
      'T05',
      'Table 5',
      [
        { foodId: 'F004', quantity: 2 },
        { foodId: 'F006', quantity: 2 },
        { foodId: 'F008', quantity: 2 },
      ],
      'Pending',
      'Unpaid',
      'Cash',
      daysAgoIso(0, 13, 15),
      'Extra coconut chutney.',
    ),
    buildSampleOrder(
      'ORD-1003',
      foods,
      customers[2],
      'T03',
      'Table 3',
      [
        { foodId: 'F001', quantity: 3 },
        { foodId: 'F009', quantity: 1 },
        { foodId: 'F007', quantity: 4 },
        { foodId: 'F011', quantity: 2 },
      ],
      'Completed',
      'Paid',
      'Card',
      daysAgoIso(0, 11, 50),
    ),
    buildSampleOrder(
      'ORD-1004',
      foods,
      customers[3],
      '',
      'Takeaway',
      [
        { foodId: 'F002', quantity: 2 },
        { foodId: 'F005', quantity: 2 },
        { foodId: 'F012', quantity: 4 },
      ],
      'Completed',
      'Paid',
      'UPI',
      daysAgoIso(0, 10, 20),
      'Pack gravy separately.',
    ),
    buildSampleOrder(
      'ORD-1005',
      foods,
      customers[4],
      'T04',
      'Table 4',
      [
        { foodId: 'F001', quantity: 2 },
        { foodId: 'F003', quantity: 2 },
        { foodId: 'F007', quantity: 3 },
      ],
      'Completed',
      'Paid',
      'Cash',
      daysAgoIso(1, 20, 10),
    ),
    buildSampleOrder(
      'ORD-1006',
      foods,
      customers[5],
      'T01',
      'Table 1',
      [
        { foodId: 'F004', quantity: 1 },
        { foodId: 'F005', quantity: 1 },
        { foodId: 'F007', quantity: 2 },
      ],
      'Completed',
      'Paid',
      'UPI',
      daysAgoIso(2, 19, 45),
    ),
    buildSampleOrder(
      'ORD-1007',
      foods,
      customers[0],
      'T06',
      'Table 6',
      [
        { foodId: 'F002', quantity: 1 },
        { foodId: 'F003', quantity: 1 },
      ],
      'Cancelled',
      'Unpaid',
      'Cash',
      daysAgoIso(2, 14, 10),
      'Customer rescheduled.',
    ),
    buildSampleOrder(
      'ORD-1008',
      foods,
      customers[2],
      'T07',
      'Table 7',
      [
        { foodId: 'F001', quantity: 4 },
        { foodId: 'F005', quantity: 2 },
        { foodId: 'F012', quantity: 6 },
        { foodId: 'F008', quantity: 4 },
      ],
      'Completed',
      'Paid',
      'Card',
      daysAgoIso(3, 20, 30),
    ),
    buildSampleOrder(
      'ORD-1009',
      foods,
      customers[3],
      'T02',
      'Table 2',
      [
        { foodId: 'F004', quantity: 3 },
        { foodId: 'F006', quantity: 3 },
      ],
      'Completed',
      'Paid',
      'UPI',
      daysAgoIso(4, 9, 40),
    ),
    buildSampleOrder(
      'ORD-1010',
      foods,
      customers[1],
      'T03',
      'Table 3',
      [
        { foodId: 'F009', quantity: 1 },
        { foodId: 'F007', quantity: 4 },
        { foodId: 'F008', quantity: 2 },
      ],
      'Completed',
      'Paid',
      'Cash',
      daysAgoIso(5, 13, 25),
    ),
    buildSampleOrder(
      'ORD-1011',
      foods,
      customers[4],
      '',
      'Takeaway',
      [
        { foodId: 'F001', quantity: 2 },
        { foodId: 'F011', quantity: 2 },
      ],
      'Completed',
      'Paid',
      'UPI',
      daysAgoIso(6, 19, 15),
    ),
  ];

  const settings = {
    name: 'Spice Garden Restaurant',
    tagline: 'Authentic South & North Indian Kitchen',
    address: '42 Anna Salai, T. Nagar, Chennai - 600017',
    phone: '044-24345678',
    email: 'billing@spicegarden.in',
    gstin: '33AABCS1429B1Z5',
    gstRate: 5,
    footerNote: 'Thank you for dining with us. Please visit again!',
  };

  return { foods, customers, tables, orders, settings };
}
