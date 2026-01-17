import React, { useState, useEffect } from 'react';
import { invoiceApi } from '../api';
import { FaCalendarAlt, FaFileAlt, FaPrint, FaArrowLeft } from 'react-icons/fa';
import { Link } from 'react-router-dom';

const DailySalesReportPage = () => {
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
    const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
    const [dailyItems, setDailyItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [summary, setSummary] = useState({ totalQty: 0, totalCash: 0 });

    useEffect(() => {
        fetchDailySales();
    }, [startDate, endDate]);

    const fetchDailySales = async () => {
        setLoading(true);
        try {
            const { data } = await invoiceApi.getAll();

            // 1. Filter invoices for the selected date range
            const dayInvoices = data.filter(inv => {
                const invDate = inv.created_at ? inv.created_at.split('T')[0] : '';
                return invDate >= startDate && invDate <= endDate;
            });

            // 2. Flatten invoices into item-level rows
            const flattened = [];
            let qTotal = 0;
            let cTotal = 0;

            dayInvoices.forEach(inv => {
                const time = new Date(inv.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                inv.items.forEach(item => {
                    flattened.push({
                        id: `${inv.id}-${item.product}`,
                        time: time,
                        invoice_number: inv.invoice_number,
                        customer: inv.customer_name,
                        product: item.product_name,
                        brand: item.product_brand,
                        quantity: parseFloat(item.quantity),
                        price: parseFloat(item.price_at_sale),
                        total: parseFloat(item.quantity) * parseFloat(item.price_at_sale)
                    });
                    qTotal += parseFloat(item.quantity);
                });
                // Note: The grand total summary uses item totals to be granular, 
                // but we could also use inv.total_amount if we want to include discounts in the cash collected.
                // However, the prompt asks for "Grand Total for the day". 
                // Usually, Cash Collected = Sum of (Invoice Totals).
                cTotal += parseFloat(inv.total_amount);
            });

            setDailyItems(flattened);
            setSummary({ totalQty: qTotal, totalCash: cTotal });
            setLoading(false);
        } catch (error) {
            console.error("Failed to fetch daily sales", error);
            setLoading(false);
        }
    };

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6 printable-area">

            {/* Header Section */}
            <div className="flex flex-col md:flex-row justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100 gap-4 no-print">
                <div className="flex items-center gap-4">
                    <Link to="/reports" className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition">
                        <FaArrowLeft className="text-gray-600" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800">Daily Sales Report</h1>
                        <p className="text-gray-500 text-sm">Item-level granular breakdown</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-gray-400 uppercase">From</span>
                        <div className="relative">
                            <FaCalendarAlt className="absolute left-3 top-3 text-blue-500" />
                            <input
                                type="date"
                                className="pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-700"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-gray-400 uppercase">To</span>
                        <div className="relative">
                            <FaCalendarAlt className="absolute left-3 top-3 text-blue-500" />
                            <input
                                type="date"
                                className="pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-700"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                            />
                        </div>
                    </div>
                    <button
                        onClick={handlePrint}
                        className="bg-blue-600 text-white px-5 py-2 rounded-xl font-bold shadow-md hover:bg-blue-700 transition flex items-center gap-2"
                    >
                        <FaPrint /> Print Report
                    </button>
                </div>
            </div>

            {/* Print Only Header (Hidden in Browser) */}
            <div className="hidden print:block text-center border-b-2 border-black pb-4 mb-6">
                <h1 className="text-3xl font-black">BINLAAL CLOTH HOUSE</h1>
                <h2 className="text-xl font-bold">Sales Summary Report</h2>
                <p className="text-sm">{startDate} To {endDate}</p>
            </div>

            {/* Main Table Content */}
            <div className="bg-white shadow-xl rounded-2xl overflow-hidden border border-gray-100">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-gray-50 text-gray-600 uppercase text-xs font-bold tracking-wider">
                        <tr>
                            <th className="p-4 border-b">Time</th>
                            <th className="p-4 border-b">Invoice #</th>
                            <th className="p-4 border-b">Customer</th>
                            <th className="p-4 border-b">Brand</th>
                            <th className="p-4 border-b">Product / Design</th>
                            <th className="p-4 border-b text-center">Qty</th>
                            <th className="p-4 border-b text-right">Unit Price</th>
                            <th className="p-4 border-b text-right">Line Total</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {loading ? (
                            <tr><td colSpan="8" className="p-10 text-center text-gray-500">Loading data...</td></tr>
                        ) : dailyItems.length === 0 ? (
                            <tr><td colSpan="8" className="p-16 text-center text-gray-400 font-medium">No sales recorded for this date.</td></tr>
                        ) : (
                            dailyItems.map((item, idx) => (
                                <tr key={item.id} className={`${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-blue-50 transition`}>
                                    <td className="p-4 text-gray-500 text-sm">{item.time}</td>
                                    <td className="p-4 font-bold text-blue-600 font-mono">{item.invoice_number}</td>
                                    <td className="p-4 text-gray-700 font-medium">{item.customer}</td>
                                    <td className="p-4 text-gray-600">{item.brand}</td>
                                    <td className="p-4">
                                        <div className="font-bold text-gray-800">{item.product}</div>
                                    </td>
                                    <td className="p-4 text-center font-bold text-gray-800">{item.quantity}</td>
                                    <td className="p-4 text-right font-mono text-gray-600">{item.price.toLocaleString()}</td>
                                    <td className="p-4 text-right font-mono font-bold text-blue-700">{item.total.toLocaleString()}</td>
                                </tr>
                            ))
                        )}
                    </tbody>

                    {/* Footer Summary */}
                    {!loading && dailyItems.length > 0 && (
                        <tfoot className="bg-gray-800 text-white">
                            <tr className="text-lg">
                                <td colSpan="5" className="p-4 text-right font-bold border-t border-gray-700">Daily Totals:</td>
                                <td className="p-4 text-center font-black border-t border-gray-700">{summary.totalQty.toFixed(2)} Items</td>
                                <td colSpan="2" className="p-4 text-right font-black border-t border-gray-700">
                                    <span className="text-green-400">Rs {summary.totalCash.toLocaleString()}</span>
                                </td>
                            </tr>
                        </tfoot>
                    )}
                </table>
            </div>

            {/* Print only footer */}
            <div className="hidden print:block mt-8 text-right text-xs">
                <p>Generated on: {new Date().toLocaleString()}</p>
                <p>Software by BinLaal Systems</p>
            </div>
        </div>
    );
};

export default DailySalesReportPage;
