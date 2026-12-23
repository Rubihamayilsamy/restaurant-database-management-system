import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LogOut, Menu, Plus } from 'lucide-react';
import {
  Customer,
  FoodItem,
  Order,
  OrderStatus,
  PageId,
  PaymentMethod,
  PaymentStatus,
  RestaurantDatabase,
  RestaurantSettings,
  RestaurantTable,
  ToastMessage,
} from './types/restaurant';
import {
  clearAllDatabase,
  loadDatabase,
  resetToSampleDatabase,
  saveDatabase,
} from './utils/storage';
import {
  AuthSession,
  clearAuthSession,
  loadAuthSession,
  saveAuthSession,
} from './utils/auth';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { FoodPage } from './pages/FoodPage';
import { CustomersPage } from './pages/CustomersPage';
import { TablesPage } from './pages/TablesPage';
import { OrdersPage } from './pages/OrdersPage';
import { BillingPage } from './pages/BillingPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

const PAGE_TITLES: Record<PageId, string> = {
  dashboard: 'Dashboard',
  food: 'Food Management',
  customers: 'Customer Management',
  tables: 'Table Management',
  orders: 'Order Management',
  billing: 'Billing',
  reports: 'Reports',
  settings: 'Settings',
};

export default function App() {
  const [authSession, setAuthSession] = useState<AuthSession | null>(() => loadAuthSession());
  const [db, setDb] = useState<RestaurantDatabase>(() => loadDatabase());
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [ordersInitialMode, setOrdersInitialMode] = useState<'history' | 'create'>('history');
  const [ordersVisitKey, setOrdersVisitKey] = useState(0);
  const [selectedBillOrderId, setSelectedBillOrderId] = useState<string>('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastIdRef = useRef(1);

  // Persist every change automatically to LocalStorage
  useEffect(() => {
    saveDatabase(db);
  }, [db]);

  const notify = useCallback((type: ToastMessage['type'], text: string) => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleLoginSuccess = (email: string) => {
    const session = saveAuthSession(email);
    setAuthSession(session);
    setActivePage('dashboard');
    notify('success', 'Signed in successfully. Welcome back!');
  };

  const handleLogout = () => {
    clearAuthSession();
    setAuthSession(null);
    setMobileMenuOpen(false);
    setActivePage('dashboard');
    notify('info', 'You have been logged out.');
  };

  const pendingOrdersCount = useMemo(
    () => db.orders.filter((o) => o.status === 'Pending' || o.status === 'Preparing').length,
    [db.orders],
  );

  const navigateTo = (page: PageId) => {
    if (page === 'orders') {
      setOrdersInitialMode('history');
      setOrdersVisitKey((k) => k + 1);
    }
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartNewOrder = () => {
    setOrdersInitialMode('create');
    setOrdersVisitKey((k) => k + 1);
    setActivePage('orders');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewBill = (orderId: string) => {
    setSelectedBillOrderId(orderId);
    setActivePage('billing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Food CRUD
  const handleAddFood = (food: FoodItem) => {
    setDb((prev) => ({ ...prev, foods: [...prev.foods, food] }));
    notify('success', `Added "${food.name}" to the menu.`);
  };

  const handleUpdateFood = (food: FoodItem) => {
    setDb((prev) => ({
      ...prev,
      foods: prev.foods.map((item) => (item.id === food.id ? food : item)),
    }));
    notify('success', `Updated "${food.name}".`);
  };

  const handleDeleteFood = (id: string) => {
    const target = db.foods.find((f) => f.id === id);
    setDb((prev) => ({ ...prev, foods: prev.foods.filter((item) => item.id !== id) }));
    notify('success', `Deleted "${target?.name || id}" from the menu.`);
  };

  // Customer CRUD
  const handleAddCustomer = (customer: Customer) => {
    setDb((prev) => ({ ...prev, customers: [...prev.customers, customer] }));
    notify('success', `Customer "${customer.name}" added.`);
  };

  const handleUpdateCustomer = (customer: Customer) => {
    setDb((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => (c.id === customer.id ? customer : c)),
    }));
    notify('success', `Updated customer "${customer.name}".`);
  };

  const handleDeleteCustomer = (id: string) => {
    const target = db.customers.find((c) => c.id === id);
    setDb((prev) => ({ ...prev, customers: prev.customers.filter((c) => c.id !== id) }));
    notify('success', `Deleted customer "${target?.name || id}".`);
  };

  // Table CRUD
  const handleAddTable = (table: RestaurantTable) => {
    setDb((prev) => ({ ...prev, tables: [...prev.tables, table] }));
    notify('success', `${table.number} added.`);
  };

  const handleUpdateTable = (table: RestaurantTable) => {
    setDb((prev) => ({
      ...prev,
      tables: prev.tables.map((t) => (t.id === table.id ? table : t)),
    }));
    notify('success', `${table.number} updated (${table.status}).`);
  };

  const handleDeleteTable = (id: string) => {
    const target = db.tables.find((t) => t.id === id);
    setDb((prev) => ({ ...prev, tables: prev.tables.filter((t) => t.id !== id) }));
    notify('success', `${target?.number || id} deleted.`);
  };

  // Orders CRUD
  const handleCreateOrder = (order: Order, occupyTableId?: string) => {
    setDb((prev) => ({
      ...prev,
      orders: [order, ...prev.orders],
      tables: occupyTableId
        ? prev.tables.map((t) => (t.id === occupyTableId ? { ...t, status: 'Occupied' } : t))
        : prev.tables,
    }));
    setSelectedBillOrderId(order.id);
    notify('success', `Order ${order.id} created successfully.`);
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    setDb((prev) => {
      const target = prev.orders.find((o) => o.id === orderId);
      const nextOrders = prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status,
              paymentStatus: status === 'Completed' ? 'Paid' : o.paymentStatus,
            }
          : o,
      );

      // If an order linked to a table is completed or cancelled, free that table if no other active order uses it
      let nextTables = prev.tables;
      if (target?.tableId && (status === 'Completed' || status === 'Cancelled')) {
        const stillUsed = nextOrders.some(
          (o) =>
            o.tableId === target.tableId &&
            (o.status === 'Pending' || o.status === 'Preparing'),
        );
        if (!stillUsed) {
          nextTables = prev.tables.map((t) =>
            t.id === target.tableId ? { ...t, status: 'Available' } : t,
          );
        }
      }

      return { ...prev, orders: nextOrders, tables: nextTables };
    });
    notify('success', `Order ${orderId} updated to ${status}.`);
  };

  const handleUpdatePayment = (
    orderId: string,
    paymentStatus: PaymentStatus,
    paymentMethod: PaymentMethod,
  ) => {
    setDb((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId ? { ...o, paymentStatus, paymentMethod } : o,
      ),
    }));
  };

  const handleDeleteOrder = (orderId: string) => {
    setDb((prev) => ({
      ...prev,
      orders: prev.orders.filter((o) => o.id !== orderId),
    }));
    if (selectedBillOrderId === orderId) setSelectedBillOrderId('');
    notify('success', `Order ${orderId} deleted.`);
  };

  // Settings & Data Management
  const handleSaveSettings = (settings: RestaurantSettings) => {
    setDb((prev) => ({ ...prev, settings }));
    notify('success', 'Restaurant settings saved.');
  };

  const handleResetSample = () => {
    const sample = resetToSampleDatabase();
    setDb(sample);
    setSelectedBillOrderId(sample.orders[0]?.id || '');
    notify('success', 'Database reset to fresh sample data.');
  };

  const handleClearAll = () => {
    const empty = clearAllDatabase();
    setDb(empty);
    setSelectedBillOrderId('');
    notify('info', 'All food, customer, table, and order records cleared.');
  };

  const handleImportDatabase = (data: RestaurantDatabase) => {
    setDb(data);
    setSelectedBillOrderId(data.orders[0]?.id || '');
    notify('success', 'Backup imported and saved to LocalStorage.');
  };

  if (!authSession) {
    return (
      <>
        <LoginPage restaurantName={db.settings.name} onLoginSuccess={handleLoginSuccess} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#231F1A]">
      <Sidebar
        activePage={activePage}
        onSelectPage={navigateTo}
        restaurantName={db.settings.name}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        pendingOrdersCount={pendingOrdersCount}
        userEmail={authSession.email}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <div className="lg:pl-64 flex flex-col min-h-screen print-reset">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-sm border-b border-[#E6DDD0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6DDD0] text-[#231F1A] hover:bg-[#F3ECE1] shrink-0 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#231F1A] truncate">
              {PAGE_TITLES[activePage]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleStartNewOrder}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D95D24] px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#BF4D1A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>New Order</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#231F1A] hover:bg-[#FEE2E2] hover:border-[#F5B7B7] hover:text-[#991B1B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto print-reset">
          {activePage === 'dashboard' && (
            <DashboardPage
              db={db}
              onNavigate={navigateTo}
              onViewBill={handleViewBill}
              onStartNewOrder={handleStartNewOrder}
            />
          )}

          {activePage === 'food' && (
            <FoodPage
              foods={db.foods}
              onAddFood={handleAddFood}
              onUpdateFood={handleUpdateFood}
              onDeleteFood={handleDeleteFood}
              onNotify={notify}
            />
          )}

          {activePage === 'customers' && (
            <CustomersPage
              customers={db.customers}
              orders={db.orders}
              onAddCustomer={handleAddCustomer}
              onUpdateCustomer={handleUpdateCustomer}
              onDeleteCustomer={handleDeleteCustomer}
              onNotify={notify}
            />
          )}

          {activePage === 'tables' && (
            <TablesPage
              tables={db.tables}
              onAddTable={handleAddTable}
              onUpdateTable={handleUpdateTable}
              onDeleteTable={handleDeleteTable}
              onNotify={notify}
            />
          )}

          {activePage === 'orders' && (
            <OrdersPage
              key={ordersVisitKey}
              foods={db.foods}
              customers={db.customers}
              tables={db.tables}
              orders={db.orders}
              gstRate={db.settings.gstRate}
              initialMode={ordersInitialMode}
              onCreateOrder={handleCreateOrder}
              onUpdateOrderStatus={handleUpdateOrderStatus}
              onDeleteOrder={handleDeleteOrder}
              onAddCustomer={handleAddCustomer}
              onViewBill={handleViewBill}
              onNotify={notify}
            />
          )}

          {activePage === 'billing' && (
            <BillingPage
              orders={db.orders}
              settings={db.settings}
              selectedOrderId={selectedBillOrderId}
              onSelectOrderId={setSelectedBillOrderId}
              onUpdatePayment={handleUpdatePayment}
              onNotify={notify}
            />
          )}

          {activePage === 'reports' && <ReportsPage orders={db.orders} onNotify={notify} />}

          {activePage === 'settings' && (
            <SettingsPage
              db={db}
              onSaveSettings={handleSaveSettings}
              onResetSample={handleResetSample}
              onClearAll={handleClearAll}
              onImportDatabase={handleImportDatabase}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
