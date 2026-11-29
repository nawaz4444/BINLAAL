import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaShoppingCart, FaBoxOpen, FaChartLine, FaSignOutAlt } from 'react-icons/fa';
import { authApi } from '../api';

const Navbar = () => {
    const navigate = useNavigate();

    const handleLogout = async () => {
        try { await authApi.logout(); } catch (e) { /* ignore network/token errors */ }
        authApi.clearToken();
        navigate('/login', { replace: true });
    };

    return (
        <nav className="bg-slate-800 text-white shadow-md">
            <div className="container mx-auto px-4 py-3 flex flex-wrap gap-y-2 justify-between items-center">
                {/* Logo Section */}
                <Link to="/" className="text-xl font-bold tracking-wider hover:text-gray-300">
                    BIN LAAL <span className="text-blue-400">COLLECTION</span>
                </Link>

                {/* Navigation Links */}
                <div className="flex flex-wrap gap-x-5 gap-y-2 items-center justify-end">
                    <Link to="/" className="flex items-center gap-2 hover:text-blue-300 transition">
                        <FaShoppingCart /> Point of Sale
                    </Link>

                    <Link to="/inventory" className="flex items-center gap-2 hover:text-green-300 transition">
                        <FaBoxOpen /> Inventory
                    </Link>

                    <Link to="/suppliers" className="hover:text-yellow-300 transition">
                        Suppliers
                    </Link>

                    <Link to="/returns-exchange" className="hover:text-pink-300 transition text-sm">
                        Returns & Exchange
                    </Link>

                    <Link to="/online-sale" className="hover:text-orange-300 transition font-bold">
                        Online Order
                    </Link>

                    <Link to="/cod-orders" className="hover:text-teal-300 transition text-sm bg-slate-700 px-3 py-1 rounded-full">
                        COD Status
                    </Link>

                    <Link to="/reports" className="flex items-center gap-2 hover:text-purple-300 transition">
                        <FaChartLine /> Reports
                    </Link>

                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 hover:text-red-300 transition text-sm"
                        title="Logout"
                    >
                        <FaSignOutAlt /> Logout
                    </button>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;