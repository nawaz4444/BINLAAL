import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import InventoryPage from './pages/InventoryPage';
import POSPage from './pages/POSPage';
import SupplierPage from './pages/SupplierPage';

import ReportsPage from './pages/ReportsPage';
import DailySalesReportPage from './pages/DailySalesReportPage';

import OnlineOrderPage from './pages/OnlineOrderPage';
import CODReconciliationPage from './pages/CODReconciliationPage';
import ReturnsExchangePage from './pages/ReturnsExchangePage';
import LoginPage from './pages/LoginPage';
import { authApi } from './api';

// Guards the app: no token -> send to /login
const RequireAuth = ({ children }) => {
  return authApi.isLoggedIn() ? children : <Navigate to="/login" replace />;
};

// The authenticated shell (navbar + all protected pages)
const AppShell = () => (
  <div className="min-h-screen bg-gray-50 flex flex-col">
    <Navbar />
    <div className="flex-1">
      <Routes>
        <Route path="/" element={<POSPage />} />
        <Route path="/inventory" element={<InventoryPage />} />
        <Route path="/suppliers" element={<SupplierPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/reports/daily" element={<DailySalesReportPage />} />
        <Route path="/online-sale" element={<OnlineOrderPage />} />
        <Route path="/cod-orders" element={<CODReconciliationPage />} />
        <Route path="/returns-exchange" element={<ReturnsExchangePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  </div>
);

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/*"
          element={
            <RequireAuth>
              <AppShell />
            </RequireAuth>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
