import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { FaMoon, FaChartBar, FaMoneyBillWave, FaSpinner, FaFileAlt, FaWallet, FaHandHoldingUsd, FaPlus, FaTrash } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { reportApi, invoiceApi, expenseApi } from '../api';

const ReportsPage = () => {
    const [zakatData, setZakatData] = useState(null);
    const [salesData, setSalesData] = useState([]);
    const [summary, setSummary] = useState({
        total_sales: 0,
        total_expenses: 0,
        total_supplier_payments: 0,
        net_balance: 0
    });
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showExpenseModal, setShowExpenseModal] = useState(false);
    const [newExpense, setNewExpense] = useState({ category: 'OTHER', amount: '', description: '' });

    useEffect(() => {
        fetchData();
        fetchExpenses();
    }, []);

    const fetchData = async () => {
        try {
            // 1. Fetch Zakat
            const zakatRes = await reportApi.getZakat().catch(err => ({ data: { zakat_payable_amount: 0 } }));
            setZakatData(zakatRes.data);

            // 2. Fetch Business Summary
            const summaryRes = await reportApi.getSummary().catch(err => ({ data: summary }));
            setSummary(summaryRes.data);

            // 3. Fetch Invoices for Chart
            const invoicesRes = await invoiceApi.getAll().catch(err => ({ data: [] }));
            const invoices = invoicesRes.data;

            if (invoices.length > 0) {
                const grouped = invoices.reduce((acc, inv) => {
                    const date = inv.created_at ? inv.created_at.split('T')[0] : 'Unknown';
                    acc[date] = (acc[date] || 0) + parseFloat(inv.total_amount);
                    return acc;
                }, {});

                const chartData = Object.keys(grouped).map(date => ({
                    date,
                    sales: grouped[date]
                })).sort((a, b) => new Date(a.date) - new Date(b.date));

                setSalesData(chartData);
            }
            setLoading(false);
        } catch (error) {
            console.error("Error fetching report data", error);
            setLoading(false);
        }
    };

    const fetchExpenses = async () => {
        try {
            const { data } = await expenseApi.getAll();
            setExpenses(data);
        } catch (err) {
            console.error("Failed to fetch expenses", err);
        }
    };

    const handleAddExpense = async (e) => {
        e.preventDefault();
        try {
            await expenseApi.create(newExpense);
            setShowExpenseModal(false);
            setNewExpense({ category: 'OTHER', amount: '', description: '' });
            fetchData();
            fetchExpenses();
        } catch (err) {
            alert("Error adding expense");
        }
    };

    const handleDeleteExpense = async (id) => {
        if (!window.confirm("Delete this expense?")) return;
        try {
            await expenseApi.delete(id);
            fetchData();
            fetchExpenses();
        } catch (err) {
            alert("Error deleting expense");
        }
    };

    if (loading) return (
        <div className="flex h-screen items-center justify-center">
            <FaSpinner className="animate-spin text-4xl text-blue-600" />
        </div>
    );

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-8">
            <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
                        <FaChartBar className="text-blue-600" /> Business Analytics
                    </h1>
                    <p className="text-gray-500">Overall financial health and performance summary</p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={() => setShowExpenseModal(true)}
                        className="bg-red-600 text-white px-6 py-2 rounded-xl font-bold shadow hover:bg-red-700 transition flex items-center gap-2"
                    >
                        <FaPlus /> Record Expense
                    </button>
                    <Link to="/reports/daily" className="bg-blue-600 text-white px-6 py-2 rounded-xl font-bold shadow hover:bg-blue-700 transition flex items-center gap-2">
                        <FaFileAlt /> Daily Sales Report
                    </Link>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Total Sales Card */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border-b-4 border-green-500">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-gray-500 font-medium mb-1">Total Sales</p>
                            <h2 className="text-2xl font-bold text-gray-800">Rs {parseFloat(summary.total_sales).toLocaleString()}</h2>
                        </div>
                        <div className="bg-green-100 p-3 rounded-xl">
                            <FaMoneyBillWave className="text-xl text-green-600" />
                        </div>
                    </div>
                </div>

                {/* Total Expenses Card */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border-b-4 border-red-500">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-gray-500 font-medium mb-1">Total Expenses</p>
                            <h2 className="text-2xl font-bold text-gray-800">Rs {parseFloat(summary.total_expenses).toLocaleString()}</h2>
                        </div>
                        <div className="bg-red-100 p-3 rounded-xl">
                            <FaWallet className="text-xl text-red-600" />
                        </div>
                    </div>
                </div>

                {/* Supplier Payments Card */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border-b-4 border-orange-500">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-gray-500 font-medium mb-1">Supplier Payments</p>
                            <h2 className="text-2xl font-bold text-gray-800">Rs {parseFloat(summary.total_supplier_payments).toLocaleString()}</h2>
                        </div>
                        <div className="bg-orange-100 p-3 rounded-xl">
                            <FaHandHoldingUsd className="text-xl text-orange-600" />
                        </div>
                    </div>
                </div>

                {/* Net Balance Card */}
                <div className={`rounded-2xl p-6 shadow-lg transform transition hover:scale-105 text-white ${summary.net_balance >= 0 ? 'bg-gradient-to-br from-blue-700 to-indigo-800' : 'bg-gradient-to-br from-red-700 to-pink-800'}`}>
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-indigo-100 font-medium mb-1">Net Balance</p>
                            <h2 className="text-3xl font-bold">Rs {parseFloat(summary.net_balance).toLocaleString()}</h2>
                        </div>
                        <div className="bg-white bg-opacity-20 p-3 rounded-xl">
                            <FaChartBar className="text-xl text-white" />
                        </div>
                    </div>
                    <p className="mt-2 text-xs opacity-70">Sales - Expense - Payments</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Charts Section */}
                <div className="lg:col-span-2 space-y-8">
                    <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-50">
                        <h3 className="text-xl font-bold text-gray-800 mb-6">Daily Sales Performance</h3>
                        <div className="h-80 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={salesData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="date" tick={{ fill: '#6b7280' }} tickLine={false} />
                                    <YAxis
                                        tick={{ fill: '#6b7280' }}
                                        tickLine={false}
                                        axisLine={false}
                                        tickFormatter={(value) => `Rs ${value / 1000}k`}
                                    />
                                    <Tooltip
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                                        formatter={(value) => [`Rs ${value.toLocaleString()}`, 'Sales']}
                                    />
                                    <Bar dataKey="sales" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={40} name="Daily Sales" />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Zakat (Moved here) */}
                    <div className="bg-gradient-to-br from-indigo-900 to-purple-800 text-white rounded-2xl p-8 shadow-xl">
                        <div className="flex justify-between items-center">
                            <div>
                                <p className="text-indigo-200 font-medium mb-1">Estimated Zakat Payable</p>
                                <h2 className="text-5xl font-bold">Rs {parseFloat(zakatData?.zakat_payable_amount || 0).toLocaleString()}</h2>
                                <p className="mt-4 text-sm text-indigo-300 max-w-md">
                                    Calculated as 2.5% of your current total inventory value (at cost price).
                                    This is a guide to help you fulfill your religious obligation.
                                </p>
                            </div>
                            <div className="hidden md:block bg-white bg-opacity-10 p-6 rounded-3xl">
                                <FaMoon size={64} className="text-yellow-300" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Recent Expenses List */}
                <div className="bg-white rounded-2xl shadow-lg border border-gray-50 overflow-hidden flex flex-col">
                    <div className="p-6 border-b bg-gray-50 flex justify-between items-center">
                        <h3 className="font-bold text-gray-800">Recent Expenses</h3>
                        <span className="text-xs font-bold text-red-500 bg-red-50 px-2 py-1 rounded">Last 10</span>
                    </div>
                    <div className="flex-1 overflow-y-auto max-h-[600px]">
                        {expenses.length === 0 ? (
                            <div className="p-10 text-center text-gray-400">
                                <FaWallet size={40} className="mx-auto mb-3 opacity-20" />
                                <p>No expenses recorded yet</p>
                            </div>
                        ) : (
                            <div className="divide-y divide-gray-50">
                                {expenses.slice(0, 10).map(exp => (
                                    <div key={exp.id} className="p-4 hover:bg-gray-50 transition flex justify-between items-center group">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-gray-100 text-gray-500">
                                                    {exp.category}
                                                </span>
                                                <span className="text-xs text-gray-400">{new Date(exp.date).toLocaleDateString()}</span>
                                            </div>
                                            <p className="text-sm font-medium mt-1 text-gray-700">{exp.description}</p>
                                        </div>
                                        <div className="text-right flex items-center gap-3">
                                            <span className="font-bold text-red-600">Rs {parseFloat(exp.amount).toLocaleString()}</span>
                                            <button
                                                onClick={() => handleDeleteExpense(exp.id)}
                                                className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"
                                            >
                                                <FaTrash size={12} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="p-4 border-t bg-gray-50 text-center">
                        <button onClick={() => setShowExpenseModal(true)} className="text-blue-600 text-sm font-bold hover:underline">
                            + Add New Expense
                        </button>
                    </div>
                </div>
            </div>

            {/* Expense Modal */}
            {showExpenseModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                    <div className="bg-white rounded-2xl shadow-2xl w-[400px] p-8">
                        <h2 className="text-2xl font-bold text-gray-800 mb-6">Record Expense</h2>
                        <form onSubmit={handleAddExpense} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Category</label>
                                <select
                                    className="w-full border rounded-xl p-3 bg-gray-50 outline-none focus:ring-2 ring-blue-500"
                                    value={newExpense.category}
                                    onChange={e => setNewExpense({ ...newExpense, category: e.target.value })}
                                >
                                    <option value="RENT">Rent</option>
                                    <option value="UTILITY">Utility Bill</option>
                                    <option value="SALARY">Salary</option>
                                    <option value="TEA_CONVEYANCE">Tea & Conveyance</option>
                                    <option value="OTHER">Other</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Amount (Rs)</label>
                                <input
                                    type="number"
                                    required
                                    className="w-full border rounded-xl p-3 bg-gray-50 outline-none focus:ring-2 ring-blue-500"
                                    placeholder="e.g. 5000"
                                    value={newExpense.amount}
                                    onChange={e => setNewExpense({ ...newExpense, amount: e.target.value })}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Description</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full border rounded-xl p-3 bg-gray-50 outline-none focus:ring-2 ring-blue-500"
                                    placeholder="e.g. Electricity bill for Dec"
                                    value={newExpense.description}
                                    onChange={e => setNewExpense({ ...newExpense, description: e.target.value })}
                                />
                            </div>
                            <div className="flex gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowExpenseModal(false)}
                                    className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-bold"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-bold shadow-lg hover:bg-blue-700 transition"
                                >
                                    Save Expense
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ReportsPage;
