import React, { useState, useEffect } from 'react';
import { invoiceApi } from '../api';
import { FaCheck, FaTruck, FaBoxOpen, FaPrint } from 'react-icons/fa';
import InvoiceModal from '../components/InvoiceModal';

const CODReconciliationPage = () => {
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedInvoice, setSelectedInvoice] = useState(null);
    const [showInvoiceModal, setShowInvoiceModal] = useState(false);

    useEffect(() => {
        fetchPendingInvoices();
    }, []);

    const fetchPendingInvoices = async () => {
        try {
            const { data } = await invoiceApi.getAll();
            // Filter strictly for ONLINE + PENDING logic
            // Assuming API returns all, we filter client side for now. 
            // Ideally backend should support ?status=PENDING
            const pending = data.filter(inv => inv.payment_status === 'PENDING' && inv.order_type === 'ONLINE');
            setInvoices(pending);
            setLoading(false);
        } catch (error) {
            console.error("Failed to load invoices", error);
            setLoading(false);
        }
    };

    const handleMarkAsPaid = async (id) => {
        if (!window.confirm("Confirm payment received from courier?")) return;

        try {
            await invoiceApi.markAsPaid(id);
            // Optimistically remove from list
            setInvoices(prev => prev.filter(inv => inv.id !== id));
            alert("Payment Recorded!");
        } catch (error) {
            console.error("Failed to mark paid", error);
            alert("Error updating status");
        }
    };

    const handleMarkAsReturned = async (id) => {
        if (!window.confirm("Mark this order as RETURNED/REJECTED? This will add items back to stock!")) return;

        try {
            await invoiceApi.markAsReturned(id);
            // Optimistically remove from list
            setInvoices(prev => prev.filter(inv => inv.id !== id));
            alert("Order Cancelled and Items Restocked!");
        } catch (error) {
            console.error("Failed to mark returned", error);
            alert("Error: " + (error.response?.data?.error || "Failed to update status"));
        }
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            <div className="flex items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div className="bg-orange-100 p-3 rounded-xl text-orange-600">
                    <FaTruck size={28} />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">COD Reconciliation</h1>
                    <p className="text-gray-500 text-sm">Track pending courier payments</p>
                </div>
            </div>

            <div className="bg-white shadow-lg rounded-2xl overflow-hidden border border-gray-100">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-gray-50 text-gray-600 uppercase text-xs font-bold tracking-wider">
                        <tr>
                            <th className="p-5 border-b">Order ID</th>
                            <th className="p-5 border-b">Customer Info</th>
                            <th className="p-5 border-b">Courier</th>
                            <th className="p-5 border-b text-right">Amount</th>
                            <th className="p-5 border-b text-center">Status</th>
                            <th className="p-5 border-b text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {loading ? (
                            <tr><td colSpan="6" className="p-10 text-center text-gray-500">Loading pending orders...</td></tr>
                        ) : invoices.length === 0 ? (
                            <tr>
                                <td colSpan="6" className="p-16 text-center text-gray-400">
                                    <div className="flex flex-col items-center">
                                        <FaBoxOpen size={48} className="mb-2 opacity-50" />
                                        <p>No Pending COD Orders!</p>
                                    </div>
                                </td>
                            </tr>
                        ) : invoices.map(inv => (
                            <tr key={inv.id} className="hover:bg-orange-50 transition">
                                <td className="p-5 font-bold font-mono text-gray-700">{inv.invoice_number}</td>
                                <td className="p-5">
                                    <div className="font-bold text-gray-800">{inv.customer_name}</div>
                                    <div className="text-xs text-gray-500">{inv.phone}</div>
                                </td>
                                <td className="p-5 text-gray-600">
                                    <div className="flex gap-2 items-center">
                                        <span className="font-bold text-blue-600">{inv.courier_name}</span>
                                        <span className="text-xs bg-gray-100 px-2 rounded border">{inv.tracking_number}</span>
                                    </div>
                                </td>
                                <td className="p-5 text-right font-mono font-bold text-gray-800">
                                    Rs {parseFloat(inv.total_amount).toLocaleString()}
                                </td>
                                <td className="p-5 text-center">
                                    <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-xs font-bold border border-orange-200">
                                        Pending Payment
                                    </span>
                                </td>
                                <td className="p-5 text-center">
                                    <div className="flex flex-col gap-2">
                                        <button
                                            onClick={() => handleMarkAsPaid(inv.id)}
                                            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-bold shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 text-xs"
                                        >
                                            <FaCheck /> Mark Paid
                                        </button>
                                        <button
                                            onClick={() => {
                                                setSelectedInvoice(inv);
                                                setShowInvoiceModal(true);
                                            }}
                                            className="bg-blue-50 hover:bg-blue-100 text-blue-600 px-4 py-2 rounded-lg font-bold border border-blue-200 transition flex items-center justify-center gap-2 text-xs"
                                        >
                                            <FaPrint /> Print Invoice
                                        </button>
                                        <button
                                            onClick={() => handleMarkAsReturned(inv.id)}
                                            className="bg-red-50 hover:bg-red-100 text-red-600 px-4 py-2 rounded-lg font-bold border border-red-200 transition flex items-center justify-center gap-2 text-xs"
                                        >
                                            Mark as Returned/Rejected
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <InvoiceModal
                isOpen={showInvoiceModal}
                onClose={() => setShowInvoiceModal(false)}
                invoice={selectedInvoice}
            />
        </div>
    );
};

export default CODReconciliationPage;
