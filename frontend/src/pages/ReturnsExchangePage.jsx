import React, { useState, useEffect } from 'react';
import { FaSearch, FaUndo, FaExchangeAlt, FaCheck, FaShoppingCart, FaSearchPlus } from 'react-icons/fa';
import { invoiceApi, productApi, returnExchangeApi } from '../api';
import InvoiceModal from '../components/InvoiceModal';

const ReturnsExchangePage = () => {
    const [orderId, setOrderId] = useState('');
    const [invoice, setInvoice] = useState(null);
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('return'); // 'return' or 'exchange'

    // Receipt Printing
    const [lastCreatedInvoice, setLastCreatedInvoice] = useState(null);
    const [showInvoiceModal, setShowInvoiceModal] = useState(false);

    // Selection states
    const [selectedItems, setSelectedItems] = useState([]); // Array of {product_id, quantity, price}
    const [exchangeProduct, setExchangeProduct] = useState(null);
    const [exchangeQty, setExchangeQty] = useState(1);
    const [searchNewItem, setSearchNewItem] = useState('');
    const [allProducts, setAllProducts] = useState([]);
    const [filteredProducts, setFilteredProducts] = useState([]);

    useEffect(() => {
        loadProducts();
    }, []);

    const loadProducts = async () => {
        try {
            const { data } = await productApi.getAll();
            setAllProducts(data);
        } catch (err) {
            console.error("Failed to load products", err);
        }
    };

    useEffect(() => {
        if (searchNewItem.trim() === '') {
            setFilteredProducts([]);
        } else {
            const lower = searchNewItem.toLowerCase();
            setFilteredProducts(allProducts.filter(p =>
                p.design_number.toLowerCase().includes(lower) ||
                p.brand_name.toLowerCase().includes(lower)
            ).slice(0, 10)); // Limit results
        }
    }, [searchNewItem, allProducts]);

    const handleSearchInvoice = async () => {
        if (!orderId) return;
        setLoading(true);
        try {
            const { data } = await invoiceApi.getAll();
            const found = data.find(inv => inv.invoice_number === orderId || inv.id.toString() === orderId);
            if (found) {
                setInvoice(found);
                setSelectedItems([]);
            } else {
                alert("Order not found!");
                setInvoice(null);
            }
        } catch (err) {
            console.error(err);
            alert("Error searching order");
        } finally {
            setLoading(false);
        }
    };

    const toggleItemSelection = (item) => {
        const isSelected = selectedItems.some(i => i.product === item.product);
        if (isSelected) {
            setSelectedItems(selectedItems.filter(i => i.product !== item.product));
        } else {
            setSelectedItems([...selectedItems, { ...item, returnQty: item.quantity }]);
        }
    };

    const updateReturnQty = (productId, qty) => {
        setSelectedItems(prev => prev.map(item =>
            item.product === productId ? { ...item, returnQty: Math.min(item.quantity, Math.max(1, qty)) } : item
        ));
    };

    // Calculations
    const refundAmount = selectedItems.reduce((acc, item) => acc + (parseFloat(item.price_at_sale) * parseFloat(item.returnQty)), 0);
    const exchangeValue = exchangeProduct ? (parseFloat(exchangeProduct.sale_price) * exchangeQty) : 0;
    const difference = exchangeValue - refundAmount;

    const handleConfirmReturn = async () => {
        if (selectedItems.length === 0) return alert("Select at least one item");
        if (!window.confirm(`Confirm refund of Rs ${refundAmount.toLocaleString()}?`)) return;

        try {
            const payload = {
                invoice_id: invoice.id,
                items: selectedItems.map(item => ({
                    product_id: item.product,
                    quantity: item.returnQty
                }))
            };

            const { data } = await returnExchangeApi.processReturn(payload);
            setLastCreatedInvoice(data);
            setShowInvoiceModal(true);

            // alert("Return Successful! Inventory updated.");
            setInvoice(null);
            setOrderId('');
            setSelectedItems([]);
        } catch (err) {
            console.error(err);
            alert("Error processing return: " + (err.response?.data?.error || "Check console"));
        }
    };

    const handleConfirmExchange = async () => {
        if (selectedItems.length !== 1) return alert("Please select exactly ONE item to return for exchange.");
        if (!exchangeProduct) return alert("Please select a new item to exchange with.");

        const msg = difference > 0 ? `Customer pays Rs ${difference.toLocaleString()}` :
            difference < 0 ? `Refund due Rs ${Math.abs(difference).toLocaleString()}` :
                "Even Exchange";

        if (!window.confirm(`Confirm Exchange? ${msg}`)) return;

        try {
            const { data } = await returnExchangeApi.processExchange({
                invoice_id: invoice.id,
                returned_product_id: selectedItems[0].product,
                returned_qty: selectedItems[0].returnQty,
                exchanged_product_id: exchangeProduct.id,
                exchanged_qty: exchangeQty,
                amount_diff: difference
            });

            setLastCreatedInvoice(data);
            setShowInvoiceModal(true);

            // alert("Exchange Successful! Inventory updated.");
            setInvoice(null);
            setOrderId('');
            setSelectedItems([]);
            setExchangeProduct(null);
        } catch (err) {
            console.error(err);
            alert("Error processing exchange: " + (err.response?.data?.error || "Unknown error"));
        }
    };

    return (
        <div className="p-6 max-w-6xl mx-auto space-y-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800">Returns & Exchange</h1>
                    <p className="text-gray-500 text-sm">Handle customer returns and product exchanges</p>
                </div>
                <div className="flex gap-2">
                    <div className="relative">
                        <FaSearch className="absolute left-3 top-3 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Order ID (e.g. INV-0001)"
                            className="pl-10 pr-4 py-2 border rounded-xl focus:ring-2 ring-blue-500 outline-none w-64"
                            value={orderId}
                            onChange={e => setOrderId(e.target.value)}
                            onKeyPress={e => e.key === 'Enter' && handleSearchInvoice()}
                        />
                    </div>
                    <button
                        onClick={handleSearchInvoice}
                        disabled={loading}
                        className="bg-blue-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-blue-700 transition"
                    >
                        {loading ? 'Searching...' : 'Search'}
                    </button>
                </div>
            </div>

            {!invoice ? (
                <div className="bg-white p-20 rounded-2xl border border-dashed border-gray-300 text-center text-gray-400">
                    <FaSearchPlus size={48} className="mx-auto mb-4 opacity-20" />
                    <p>Search for an Order ID to start a return or exchange</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                    {/* Left: Invoice Details & Item Selection */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                            <div className="bg-gray-50 p-4 border-b flex justify-between items-center">
                                <span className="font-bold text-gray-700">Order: {invoice.invoice_number}</span>
                                <span className="text-sm text-gray-500">{new Date(invoice.created_at).toLocaleDateString()}</span>
                            </div>
                            <div className="p-0">
                                <table className="w-full text-left">
                                    <thead className="bg-gray-50 text-[10px] uppercase font-bold text-gray-400">
                                        <tr>
                                            <th className="p-4">Select</th>
                                            <th className="p-4">Product</th>
                                            <th className="p-4 text-center">Original Qty</th>
                                            <th className="p-4 text-center">Return Qty</th>
                                            <th className="p-4 text-right">Price</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-50">
                                        {invoice.items.map(item => {
                                            const isSelected = selectedItems.some(i => i.product === item.product);
                                            return (
                                                <tr key={item.product} className={isSelected ? 'bg-blue-50' : ''}>
                                                    <td className="p-4">
                                                        <input
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            onChange={() => toggleItemSelection(item)}
                                                        />
                                                    </td>
                                                    <td className="p-4">
                                                        <div className="font-bold text-gray-800">{item.product_brand}</div>
                                                        <div className="text-xs text-gray-500">{item.product_name}</div>
                                                    </td>
                                                    <td className="p-4 text-center font-mono">{parseFloat(item.quantity)}</td>
                                                    <td className="p-4 text-center">
                                                        {isSelected ? (
                                                            <input
                                                                type="number"
                                                                className="w-16 border rounded p-1 text-center"
                                                                value={selectedItems.find(i => i.product === item.product)?.returnQty}
                                                                onChange={e => updateReturnQty(item.product, e.target.value)}
                                                            />
                                                        ) : '-'}
                                                    </td>
                                                    <td className="p-4 text-right font-mono text-gray-600">Rs {parseFloat(item.price_at_sale).toLocaleString()}</td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    {/* Right: Actions (Tabs) */}
                    <div className="space-y-6">
                        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 flex flex-col h-full">
                            <div className="flex border-b">
                                <button
                                    onClick={() => setActiveTab('return')}
                                    className={`flex-1 py-4 font-bold text-sm flex items-center justify-center gap-2 border-b-2 transition ${activeTab === 'return' ? 'border-red-500 text-red-600 bg-red-50' : 'border-transparent text-gray-400 hover:bg-gray-50'}`}
                                >
                                    <FaUndo /> Return
                                </button>
                                <button
                                    onClick={() => setActiveTab('exchange')}
                                    className={`flex-1 py-4 font-bold text-sm flex items-center justify-center gap-2 border-b-2 transition ${activeTab === 'exchange' ? 'border-blue-500 text-blue-600 bg-blue-50' : 'border-transparent text-gray-400 hover:bg-gray-50'}`}
                                >
                                    <FaExchangeAlt /> Exchange
                                </button>
                            </div>

                            <div className="p-6 flex-1">
                                {activeTab === 'return' ? (
                                    <div className="space-y-6">
                                        <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                                            <h4 className="text-xs font-bold text-red-400 uppercase mb-2">Refund Summary</h4>
                                            <div className="flex justify-between items-end">
                                                <span className="text-gray-600 text-sm">Total Refund</span>
                                                <span className="text-2xl font-bold text-red-600 font-mono">Rs {refundAmount.toLocaleString()}</span>
                                            </div>
                                        </div>
                                        <button
                                            onClick={handleConfirmReturn}
                                            disabled={selectedItems.length === 0}
                                            className="w-full bg-red-600 text-white py-4 rounded-xl font-bold shadow-lg hover:bg-red-700 transition disabled:bg-gray-200"
                                        >
                                            Confirm Refund
                                        </button>
                                    </div>
                                ) : (
                                    <div className="space-y-6">
                                        {/* Step B: Select New Item */}
                                        <div className="space-y-4">
                                            <label className="text-xs font-bold text-gray-400 uppercase">Step B: Select New Item OUT</label>
                                            <div className="relative">
                                                <FaSearch className="absolute left-3 top-3 text-gray-400" />
                                                <input
                                                    type="text"
                                                    className="w-full pl-10 pr-4 py-2 border rounded-xl"
                                                    placeholder="Design # or Brand..."
                                                    value={searchNewItem}
                                                    onChange={(e) => setSearchNewItem(e.target.value)}
                                                />
                                                {filteredProducts.length > 0 && (
                                                    <div className="absolute top-full left-0 right-0 bg-white border rounded-xl shadow-2xl mt-1 z-50 overflow-hidden max-h-60 overflow-y-auto">
                                                        {filteredProducts.map(p => {
                                                            const isOutOfStock = p.stock_quantity <= 0;
                                                            return (
                                                                <button
                                                                    key={p.id}
                                                                    onClick={() => {
                                                                        if (!isOutOfStock) {
                                                                            setExchangeProduct(p);
                                                                            setSearchNewItem('');
                                                                        }
                                                                    }}
                                                                    disabled={isOutOfStock}
                                                                    className={`w-full text-left p-3 border-b flex justify-between items-center transition ${isOutOfStock ? 'opacity-50 cursor-not-allowed bg-gray-50' : 'hover:bg-blue-50'}`}
                                                                >
                                                                    <div>
                                                                        <div className="font-bold text-sm text-gray-800">{p.brand_name}</div>
                                                                        <div className="text-xs text-gray-500">{p.design_number}</div>
                                                                        {isOutOfStock && <span className="text-[10px] bg-red-100 text-red-600 px-1 rounded font-bold uppercase">Out of Stock</span>}
                                                                    </div>
                                                                    <div className="text-right">
                                                                        <div className="font-mono font-bold text-blue-600 text-sm">Rs {parseFloat(p.sale_price).toLocaleString()}</div>
                                                                        {!isOutOfStock && <div className="text-[10px] text-gray-400 font-bold">{parseFloat(p.stock_quantity).toFixed(0)} left</div>}
                                                                    </div>
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>

                                            {exchangeProduct && (
                                                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex justify-between items-center">
                                                    <div>
                                                        <div className="font-bold text-sm">{exchangeProduct.brand_name}</div>
                                                        <div className="text-xs text-blue-600">{exchangeProduct.design_number}</div>
                                                    </div>
                                                    <div className="flex items-center gap-3">
                                                        <input
                                                            type="number"
                                                            className="w-12 border rounded p-1 text-center"
                                                            value={exchangeQty}
                                                            onChange={e => setExchangeQty(Math.max(1, parseInt(e.target.value)))}
                                                        />
                                                        <button onClick={() => setExchangeProduct(null)} className="text-red-400">&times;</button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <div className="bg-gray-50 p-4 rounded-xl space-y-2 text-sm border">
                                            <div className="flex justify-between">
                                                <span className="text-gray-500">Return Value</span>
                                                <span className="font-mono text-red-500">- Rs {refundAmount.toLocaleString()}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-500">New Item Value</span>
                                                <span className="font-mono text-green-600">+ Rs {exchangeValue.toLocaleString()}</span>
                                            </div>
                                            <div className="border-t pt-2 flex justify-between font-bold">
                                                <span>{difference >= 0 ? 'Customer Pays' : 'Refund Due'}</span>
                                                <span className={`text-lg font-mono ${difference >= 0 ? 'text-gray-800' : 'text-blue-600'}`}>
                                                    Rs {Math.abs(difference).toLocaleString()}
                                                </span>
                                            </div>
                                        </div>

                                        <button
                                            onClick={handleConfirmExchange}
                                            disabled={selectedItems.length !== 1 || !exchangeProduct}
                                            className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold shadow-lg hover:bg-blue-700 transition disabled:bg-gray-200"
                                        >
                                            Process Exchange
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                </div>
            )}

            <InvoiceModal
                isOpen={showInvoiceModal}
                onClose={() => setShowInvoiceModal(false)}
                invoice={lastCreatedInvoice}
            />
        </div>
    );
};

export default ReturnsExchangePage;
