import React, { useState, useEffect } from 'react';
import { FaSearch, FaShoppingCart, FaTrash, FaMinus, FaPlus, FaTruck, FaUser, FaMapMarkerAlt, FaMobileAlt } from 'react-icons/fa';
import { productApi, invoiceApi } from '../api';
import InvoiceModal from '../components/InvoiceModal';

const OnlineOrderPage = () => {
    // Inventory & Cart State
    const [products, setProducts] = useState([]);
    const [filteredProducts, setFilteredProducts] = useState([]);
    const [cart, setCart] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);

    // Order Details State
    const [customerName, setCustomerName] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [courier, setCourier] = useState('TCS');
    const [trackingNumber, setTrackingNumber] = useState('');

    // UI State
    const [isProcessing, setIsProcessing] = useState(false);
    const [lastInvoice, setLastInvoice] = useState(null);
    const [showInvoiceModal, setShowInvoiceModal] = useState(false);

    // Initial Load
    useEffect(() => {
        const loadProducts = async () => {
            try {
                const { data } = await productApi.getAll();
                setProducts(data);
                setFilteredProducts(data);
                setLoading(false);
            } catch (error) {
                console.error("Error loading products", error);
                setLoading(false);
            }
        };
        loadProducts();
    }, []);

    // Search Logic
    useEffect(() => {
        const lowerTerm = searchTerm.toLowerCase();
        const filtered = products.filter(p =>
            (p.brand_name?.toLowerCase().includes(lowerTerm) || '') ||
            (p.design_number?.toLowerCase().includes(lowerTerm) || '')
        );
        setFilteredProducts(filtered);
    }, [searchTerm, products]);

    // Cart Operations
    const addToCart = (product) => {
        setCart(prev => {
            const existing = prev.find(item => item.id === product.id);
            if (existing) {
                return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
            }
            return [...prev, { ...product, quantity: 1 }];
        });
    };

    const updateQuantity = (id, msg) => {
        setCart(prev => prev.map(item => {
            if (item.id === id) {
                return { ...item, quantity: Math.max(1, item.quantity + (msg === 'inc' ? 1 : -1)) };
            }
            return item;
        }));
    };

    const removeFromCart = (id) => {
        setCart(prev => prev.filter(item => item.id !== id));
    };

    const subtotal = cart.reduce((acc, item) => acc + (parseFloat(item.sale_price) * parseFloat(item.quantity)), 0);

    // Dispatch Order
    const handleDispatch = async (e) => {
        e.preventDefault();
        if (cart.length === 0) return alert("Cart is empty!");
        if (!customerName || !phone || !address) return alert("Please fill in all customer details.");

        setIsProcessing(true);

        const payload = {
            customer_name: customerName,
            phone: phone,
            customer_address: address,
            courier_name: courier,
            tracking_number: trackingNumber,

            // Online Order Specifics
            order_type: 'ONLINE',
            payment_status: 'PENDING',
            payment_method: 'COD',

            total_amount: subtotal,
            discount_amount: 0, // Assume no discount for online for now or add field

            items: cart.map(item => ({
                product_id: item.id,
                quantity: item.quantity
            }))
        };

        try {
            const { data } = await invoiceApi.create(payload);
            setLastInvoice(data);
            setShowInvoiceModal(true);

            // alert("Order Dispatched Successfully! Stock deducted.");

            // Reset
            setCart([]);
            setCustomerName('');
            setPhone('');
            setAddress('');
            setTrackingNumber('');
            setCourier('TCS');
            setIsProcessing(false);

        } catch (error) {
            console.error("Dispatch Failed:", error);
            alert("Failed to create order. Check console.");
            setIsProcessing(false);
        }
    };

    return (
        <div className="flex flex-col h-[calc(100vh-80px)] bg-gray-50 overflow-hidden">

            {/* Top Section: Customer Details Form */}
            <div className="bg-white p-6 shadow-sm border-b z-20">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2 mb-4">
                    <FaTruck className="text-blue-600" /> Online Order Dispatch
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    <div className="relative">
                        <FaUser className="absolute left-3 top-3 text-gray-400" />
                        <input
                            className="w-full border p-2 pl-10 rounded focus:ring-2 ring-blue-500 outline-none"
                            placeholder="Customer Name"
                            value={customerName} onChange={e => setCustomerName(e.target.value)}
                        />
                    </div>
                    <div className="relative">
                        <FaMobileAlt className="absolute left-3 top-3 text-gray-400" />
                        <input
                            className="w-full border p-2 pl-10 rounded focus:ring-2 ring-blue-500 outline-none"
                            placeholder="Phone Number"
                            value={phone} onChange={e => setPhone(e.target.value)}
                        />
                    </div>
                    <div className="relative md:col-span-2">
                        <FaMapMarkerAlt className="absolute left-3 top-3 text-gray-400" />
                        <input
                            className="w-full border p-2 pl-10 rounded focus:ring-2 ring-blue-500 outline-none"
                            placeholder="Full Address"
                            value={address} onChange={e => setAddress(e.target.value)}
                        />
                    </div>

                    <div className="flex gap-2">
                        <select
                            className="border p-2 rounded bg-gray-50 font-medium"
                            value={courier} onChange={e => setCourier(e.target.value)}
                        >
                            <option value="TCS">TCS</option>
                            <option value="Leopards">Leopards</option>
                            <option value="M&P">M&P</option>
                            <option value="PostOffice">Post Office</option>
                            <option value="Other">Other</option>
                        </select>
                        <input
                            className="w-full border p-2 rounded focus:ring-2 ring-blue-500 outline-none"
                            placeholder="Tracking #"
                            value={trackingNumber} onChange={e => setTrackingNumber(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            <div className="flex-1 flex overflow-hidden">
                {/* Left: Product Selection (Reusing Table Layout) */}
                <div className="w-2/3 flex flex-col p-4 border-r bg-gray-100">
                    <div className="mb-4 bg-white p-3 rounded shadow flex items-center gap-2">
                        <FaSearch className="text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search Products..."
                            className="flex-1 outline-none text-lg"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="flex-1 overflow-auto bg-white shadow rounded-lg">
                        <table className="min-w-full text-sm text-left">
                            <thead className="bg-gray-200 text-gray-700 font-bold sticky top-0">
                                <tr>
                                    <th className="py-3 px-4">Product</th>
                                    <th className="py-3 px-4 text-center">Stock</th>
                                    <th className="py-3 px-4 text-right">Price</th>
                                    <th className="py-3 px-4 text-center">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {loading && <tr><td colSpan="4" className="p-4 text-center">Loading...</td></tr>}
                                {!loading && filteredProducts.map((p, i) => {
                                    const isOutOfStock = p.stock_quantity <= 0;
                                    return (
                                        <tr
                                            key={p.id}
                                            className={`${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'} ${isOutOfStock ? 'opacity-60 bg-gray-100' : 'hover:bg-blue-50'}`}
                                        >
                                            <td className="py-2 px-4">
                                                <div className="font-bold">{p.brand_name}</div>
                                                <div className="text-xs text-gray-500">{p.design_number}</div>
                                            </td>
                                            <td className="py-2 px-4 text-center">
                                                <span className={`px-2 py-0.5 rounded text-xs font-bold ${isOutOfStock ? 'bg-gray-200 text-gray-500' :
                                                        p.stock_quantity < 5 ? 'bg-red-100 text-red-600' :
                                                            'bg-green-100 text-green-600'
                                                    }`}>
                                                    {isOutOfStock ? 'Out of Stock' : parseFloat(p.stock_quantity)}
                                                </span>
                                            </td>
                                            <td className="py-2 px-4 text-right font-mono">{parseFloat(p.sale_price).toLocaleString()}</td>
                                            <td className="py-2 px-4 text-center">
                                                <button
                                                    onClick={() => !isOutOfStock && addToCart(p)}
                                                    disabled={isOutOfStock}
                                                    className={`px-3 py-1 rounded text-xs font-bold transition ${isOutOfStock
                                                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                                            : 'bg-blue-100 text-blue-600 hover:bg-blue-600 hover:text-white'
                                                        }`}
                                                >
                                                    {isOutOfStock ? 'N/A' : 'Add'}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Right: Cart & Actions */}
                <div className="w-1/3 flex flex-col bg-white shadow-xl z-10">
                    <div className="bg-gray-800 text-white p-4 font-bold flex justify-between items-center">
                        <span>Pack Order</span>
                        <span className="bg-gray-600 px-2 rounded text-sm">{cart.length} Items</span>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {cart.length === 0 && <p className="text-gray-400 text-center mt-10">No items in packing list</p>}
                        {cart.map(item => (
                            <div key={item.id} className="flex justify-between items-center border-b pb-2">
                                <div>
                                    <div className="font-bold text-sm">{item.brand_name}</div>
                                    <div className="text-xs text-gray-500">{item.design_number}</div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button onClick={() => updateQuantity(item.id, 'dec')} className="p-1 bg-gray-200 rounded"><FaMinus size={10} /></button>
                                    <span className="font-mono font-bold w-6 text-center">{item.quantity}</span>
                                    <button onClick={() => updateQuantity(item.id, 'inc')} className="p-1 bg-gray-200 rounded"><FaPlus size={10} /></button>
                                </div>
                                <div className="text-right">
                                    <div className="font-bold">{(item.sale_price * item.quantity).toFixed(0)}</div>
                                    <button onClick={() => removeFromCart(item.id)} className="text-red-500 text-xs"><FaTrash /></button>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="p-4 bg-gray-50 border-t space-y-4">
                        <div className="flex justify-between text-xl font-bold">
                            <span>Total (COD)</span>
                            <span>Rs {subtotal.toLocaleString()}</span>
                        </div>
                        <button
                            onClick={handleDispatch}
                            disabled={isProcessing || cart.length === 0}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg shadow-lg transition flex justify-center items-center gap-2"
                        >
                            {isProcessing ? 'Dispatching...' : <><FaTruck /> Dispatch Order</>}
                        </button>
                    </div>
                </div>
            </div>

            <InvoiceModal
                isOpen={showInvoiceModal}
                onClose={() => setShowInvoiceModal(false)}
                invoice={lastInvoice}
            />
        </div>
    );
};

export default OnlineOrderPage;
