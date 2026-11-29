import React, { useState, useEffect } from 'react';
import { supplierApi } from '../api';
import { FaPlus, FaBook, FaMoneyBillWave, FaUserTie, FaPhone, FaBuilding } from 'react-icons/fa';

const SupplierPage = () => {
    const [suppliers, setSuppliers] = useState([]);
    const [loading, setLoading] = useState(true);

    // Modals
    const [showAddModal, setShowAddModal] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [showLedgerModal, setShowLedgerModal] = useState(false);

    // Active Selection
    const [currentSupplier, setCurrentSupplier] = useState(null);
    const [ledgerData, setLedgerData] = useState([]);

    // Forms
    const [formData, setFormData] = useState({ name: '', phone: '', address: '' });
    const [paymentData, setPaymentData] = useState({
        amount: '',
        description: '',
        type: 'PAYMENT',
        date: new Date().toISOString().split('T')[0] // Default to today
    });

    useEffect(() => {
        fetchSuppliers();
    }, []);

    const fetchSuppliers = async () => {
        try {
            const { data } = await supplierApi.getAll();
            setSuppliers(data);
            setLoading(false);
        } catch (error) {
            console.error("Error fetching suppliers", error);
            setLoading(false);
        }
    };

    const handleAddSupplier = async (e) => {
        e.preventDefault();
        try {
            await supplierApi.create(formData);
            setShowAddModal(false);
            setFormData({ name: '', phone: '', address: '' });
            fetchSuppliers();
        } catch (error) {
            console.error("Error adding supplier:", error);
            const msg = error.response?.data 
                ? (typeof error.response.data === 'object' ? JSON.stringify(error.response.data) : error.response.data)
                : error.message;
            alert("Failed to add supplier: " + msg);
        }
    };

    const handleAddTransaction = async (e) => {
        e.preventDefault();
        if (!currentSupplier) return;
        try {
            await supplierApi.addTransaction(currentSupplier.id, {
                transaction_type: paymentData.type,
                amount: parseFloat(paymentData.amount),
                description: paymentData.description,
                date: paymentData.date
            });
            setShowPaymentModal(false);
            setPaymentData({
                amount: '',
                description: '',
                type: 'PAYMENT',
                date: new Date().toISOString().split('T')[0]
            });
            fetchSuppliers(); // Refresh balances
        } catch (error) {
            console.error("Transaction failed:", error);
            const msg = error.response?.data 
                ? (typeof error.response.data === 'object' ? JSON.stringify(error.response.data) : error.response.data)
                : error.message;
            alert("Transaction failed: " + msg);
        }
    };

    const openPaymentModal = (supplier) => {
        setCurrentSupplier(supplier);
        setShowPaymentModal(true);
    };

    const openLedger = async (supplier) => {
        setCurrentSupplier(supplier);
        setShowLedgerModal(true);
        setLedgerData([]); // Clear previous data
        try {
            const { data } = await supplierApi.getLedger(supplier.id);
            setLedgerData(data);
        } catch (error) {
            console.error("Failed to fetch ledger", error);
            alert("Failed to load ledger transactions");
        }
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex items-center gap-4">
                    <div className="bg-purple-100 p-3 rounded-xl text-purple-600">
                        <FaUserTie size={28} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800">Supplier Ledger</h1>
                        <p className="text-gray-500 text-sm">Manage accounts and payments</p>
                    </div>
                </div>
                <button
                    onClick={() => setShowAddModal(true)}
                    className="bg-purple-600 text-white px-6 py-3 rounded-xl font-bold shadow-lg hover:bg-purple-700 hover:shadow-xl transition flex items-center gap-2"
                >
                    <FaPlus /> Add Supplier
                </button>
            </div>

            {/* Grid View for Suppliers */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {loading ? <p>Loading suppliers...</p> : suppliers.map(s => (
                    <div key={s.id} className="bg-white rounded-2xl shadow hover:shadow-lg transition p-6 border border-gray-100 flex flex-col justify-between">
                        <div>
                            <div className="flex justify-between items-start mb-4">
                                <h3 className="text-xl font-bold text-gray-800">{s.name}</h3>
                                <span className={`px-3 py-1 rounded-full text-xs font-bold ${s.balance > 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                                    }`}>
                                    {s.balance > 0 ? 'Payable' : 'Clear'}
                                </span>
                            </div>
                            <div className="space-y-2 text-gray-600 mb-4">
                                <div className="flex items-center gap-2">
                                    <FaPhone className="text-gray-400" />
                                    <span>{s.phone || 'No Phone'}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <FaBuilding className="text-gray-400" />
                                    <span className="truncate">{s.address || 'No Address'}</span>
                                </div>
                            </div>
                            <div className="mb-4">
                                <p className="text-xs text-gray-500 uppercase tracking-wide">Current Balance</p>
                                <p className={`text-2xl font-bold ${s.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                    Rs {parseFloat(s.balance).toLocaleString()}
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t">
                            <button
                                onClick={() => openPaymentModal(s)}
                                className="flex justify-center items-center gap-2 bg-green-50 text-green-700 py-2 rounded-lg hover:bg-green-100 font-medium transition"
                            >
                                <FaMoneyBillWave /> Pay / Bill
                            </button>
                            <button
                                onClick={() => openLedger(s)}
                                className="flex justify-center items-center gap-2 bg-gray-50 text-gray-700 py-2 rounded-lg hover:bg-gray-100 font-medium transition"
                            >
                                <FaBook /> Ledger
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Add Supplier Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md transform scale-100 transition-all">
                        <h2 className="text-2xl font-bold mb-6 text-gray-800">Add New Supplier</h2>
                        <form onSubmit={handleAddSupplier} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                                <input
                                    type="text" required
                                    className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                    value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                                <input
                                    type="text" required
                                    className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                    value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                                <textarea
                                    className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                    rows="2"
                                    value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })}
                                ></textarea>
                            </div>
                            <div className="flex justify-end gap-3 mt-6">
                                <button type="button" onClick={() => setShowAddModal(false)} className="px-5 py-2 text-gray-500 hover:text-gray-700">Cancel</button>
                                <button type="submit" className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-bold shadow">Save Supplier</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Ledger Modal */}
            {showLedgerModal && currentSupplier && (
                <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[80vh] flex flex-col">
                        <div className="p-6 border-b flex justify-between items-center bg-gray-50 rounded-t-2xl">
                            <div>
                                <h2 className="text-2xl font-bold text-gray-800">Ledger History</h2>
                                <p className="text-sm text-gray-500">
                                    Account: <span className="font-bold text-blue-600">{currentSupplier.name}</span>
                                </p>
                            </div>
                            <button
                                onClick={() => setShowLedgerModal(false)}
                                className="bg-gray-200 hover:bg-red-100 hover:text-red-500 p-2 rounded-full transition"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="flex-1 overflow-auto p-6">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-gray-100 text-gray-600 uppercase text-xs font-bold sticky top-0">
                                    <tr>
                                        <th className="p-4 border-b">Date</th>
                                        <th className="p-4 border-b">Type</th>
                                        <th className="p-4 border-b">Description</th>
                                        <th className="p-4 border-b text-right">Debit (Paid)</th>
                                        <th className="p-4 border-b text-right">Credit (Purchased)</th>
                                        <th className="p-4 border-b text-right">Balance</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {ledgerData.length === 0 ? (
                                        <tr><td colSpan="6" className="p-8 text-center text-gray-500">No transactions found.</td></tr>
                                    ) : (
                                        ledgerData.map((t) => (
                                            <tr key={t.id} className="hover:bg-gray-50">
                                                <td className="p-4 text-gray-600 text-sm">
                                                    {new Date(t.date).toLocaleDateString()}
                                                </td>
                                                <td className="p-4">
                                                    <span className={`px-2 py-1 rounded text-xs font-bold ${t.transaction_type === 'PAYMENT' ? 'bg-green-100 text-green-700' :
                                                        t.transaction_type === 'RETURN' ? 'bg-orange-100 text-orange-700' :
                                                            'bg-red-100 text-red-700'
                                                        }`}>
                                                        {t.transaction_type}
                                                    </span>
                                                </td>
                                                <td className="p-4 text-gray-800">{t.description}</td>
                                                <td className="p-4 text-right font-mono text-green-700 font-bold">
                                                    {['PAYMENT', 'RETURN'].includes(t.transaction_type) ? parseFloat(t.amount).toLocaleString() : '-'}
                                                </td>
                                                <td className="p-4 text-right font-mono text-red-700 font-bold">
                                                    {t.transaction_type === 'PURCHASE' ? parseFloat(t.amount).toLocaleString() : '-'}
                                                </td>
                                                <td className={`p-4 text-right font-mono font-bold ${t.running_balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                                    {parseFloat(t.running_balance || 0).toLocaleString()}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="p-4 border-t bg-gray-50 rounded-b-2xl flex justify-between items-center text-sm">
                            <span className="text-gray-500">Showing {ledgerData.length} records</span>
                            <div className="flex gap-4 font-bold text-lg">
                                <span className="text-gray-600">Net Balance: </span>
                                <span className={currentSupplier.balance > 0 ? 'text-red-600' : 'text-green-600'}>
                                    Rs {parseFloat(currentSupplier.balance).toLocaleString()}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Transaction Modal */}
            {showPaymentModal && currentSupplier && (
                <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50">
                    <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md">
                        <h2 className="text-2xl font-bold mb-2 text-gray-800">Record Transaction</h2>
                        <p className="text-sm text-gray-500 mb-6">Updating ledger for <span className="font-bold text-gray-800">{currentSupplier.name}</span></p>

                        <form onSubmit={handleAddTransaction} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Transaction Type</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setPaymentData({ ...paymentData, type: 'PAYMENT' })}
                                        className={`py-2 rounded-lg font-bold border ${paymentData.type === 'PAYMENT' ? 'bg-green-100 border-green-500 text-green-700' : 'border-gray-200 text-gray-500'}`}
                                    >
                                        Payment (Out)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setPaymentData({ ...paymentData, type: 'PURCHASE' })}
                                        className={`py-2 rounded-lg font-bold border ${paymentData.type === 'PURCHASE' ? 'bg-red-100 border-red-500 text-red-700' : 'border-gray-200 text-gray-500'}`}
                                    >
                                        Purchase (In)
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                                <div className="relative">
                                    <span className="absolute left-3 top-3 text-gray-400">Rs</span>
                                    <input
                                        type="number" required
                                        className="w-full border border-gray-300 p-3 pl-10 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-lg font-mono"
                                        value={paymentData.amount} onChange={e => setPaymentData({ ...paymentData, amount: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Transaction Date</label>
                                <input
                                    type="date" required
                                    className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                    value={paymentData.date} onChange={e => setPaymentData({ ...paymentData, date: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Cash Handover, Bill #123"
                                    className="w-full border border-gray-300 p-3 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                    value={paymentData.description} onChange={e => setPaymentData({ ...paymentData, description: e.target.value })}
                                />
                            </div>

                            <div className="flex justify-end gap-3 mt-6">
                                <button type="button" onClick={() => setShowPaymentModal(false)} className="px-5 py-2 text-gray-500 hover:text-gray-700">Cancel</button>
                                <button type="submit" className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold shadow">Submit</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default SupplierPage;
