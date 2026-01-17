import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import InventoryPage from './pages/InventoryPage';
import POSPage from './pages/POSPage';
import SupplierPage from './pages/SupplierPage';

import ReportsPage from './pages/ReportsPage';
import DailySalesReportPage from './pages/DailySalesReportPage';

import OnlineOrderPage from './pages/OnlineOrderPage';
import CODReconciliationPage from './pages/CODReconciliationPage';
import ReturnsExchangePage from './pages/ReturnsExchangePage';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar />

        {/* Main Content Area */}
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
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;