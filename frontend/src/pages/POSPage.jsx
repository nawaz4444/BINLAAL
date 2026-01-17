import React, { useState, useEffect, useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import { FaSearch, FaShoppingCart, FaTrash, FaPrint, FaPlus, FaMinus } from 'react-icons/fa';
import { productApi, invoiceApi } from '../api';

// Invoice Component for Printing
const Invoice = React.forwardRef(({ cart = [], customerName, total = 0, discount = 0, invoiceId, date }, ref) => (
    <div ref={ref} className="printable-area p-8 bg-white text-black font-mono w-[80mm] mx-auto">
        <div className="text-center mb-4">
            <h2 className="text-xl font-bold">BIN LAAL COLLECTION</h2>
            <p className="text-[10px] italic font-bold">A SIGN OF SUSTAINABLE CHOICES</p>
            <p className="text-[9px] mt-1 leading-tight">
                Shop # G-92-93, Midway Centrum,<br />
                6th Road, Rawalpindi.
            </p>
            <p className="text-[9px]">Phone: +92 312 9840883</p>
            <div className="border-b border-black my-2"></div>
        </div>

        <div className="text-xs mb-2">
            <p><strong>Bill #:</strong> {invoiceId || 'N/A'}</p>
            <p><strong>Date:</strong> {date || new Date().toLocaleString()}</p>
            <p><strong>Customer:</strong> {customerName || 'Walk-in'}</p>
        </div>

        <table className="w-full text-xs text-left mb-2">
            <thead>
                <tr className="border-b border-black">
                    <th className="py-1">Item</th>
                    <th className="py-1 text-right">Qty</th>
                    <th className="py-1 text-right">Price</th>
                    <th className="py-1 text-right">Total</th>
                </tr>
            </thead>
            <tbody>
                {cart.length === 0 ? (
                    <tr><td colSpan="4" className="text-center py-2">No Items</td></tr>
                ) : (
                    cart.map((item, index) => (
                        <tr key={index} className="border-b border-dashed border-gray-400">
                            <td className="py-1">{item.brand_name} - {item.design_number}</td>
                            <td className="py-1 text-right">{item.quantity}</td>
                            <td className="py-1 text-right">{item.sale_price}</td>
                            <td className="py-1 text-right">{(item.sale_price * item.quantity).toFixed(0)}</td>
                        </tr>
                    ))
                )}
            </tbody>
        </table>

        <div className="text-right text-xs mt-2 space-y-1">
            <p><strong>Subtotal:</strong> {cart.reduce((acc, item) => acc + (item.sale_price * item.quantity), 0).toFixed(0)}</p>
            <p><strong>Discount:</strong> -{discount}</p>
            <div className="border-t border-black my-1"></div>
            <p className="text-lg font-bold">Total: {total}</p>
        </div>

        <div className="text-center text-[9px] mt-6 leading-tight">
            <p>Thank you for shopping with BIN LAAL!</p>
            <p>www.binlaalcollection.com</p>
            <p>FB/Insta/YT: binlaalcollection</p>
            <p className="mt-2 text-[8px] opacity-70 italic">Software by Bin Laal Collection</p>
        </div>
    </div>
));

const POSPage = () => {
    // State
    const [products, setProducts] = useState([]);
    const [filteredProducts, setFilteredProducts] = useState([]);
    const [cart, setCart] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);

    // Checkout State
    const [customerName, setCustomerName] = useState('Ali');
    const [paymentMethod, setPaymentMethod] = useState('CASH');
    const [discountType, setDiscountType] = useState('amount'); // 'percent' or 'amount'
    const [discountValue, setDiscountValue] = useState(0);
    const [isCheckingOut, setIsCheckingOut] = useState(false);
    const [lastInvoice, setLastInvoice] = useState(null);

    // Printing
    const componentRef = useRef();
    const handlePrint = useReactToPrint({
        contentRef: componentRef,
    });

    // Load Data
    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        try {
            const { data } = await productApi.getAll();
            setProducts(data);
            setFilteredProducts(data);
            setLoading(false);
        } catch (error) {
            console.error("Failed to load products", error);
            setLoading(false);
        }
    };

    // Search Logic
    useEffect(() => {
        const lowerTerm = searchTerm.toLowerCase();
        const filtered = products.filter(p =>
            (p.brand_name?.toLowerCase().includes(lowerTerm) || '') ||
            (p.design_number?.toLowerCase().includes(lowerTerm) || '')
        );
        setFilteredProducts(filtered);
    }, [searchTerm, products]);

    // Cart Logic
    const addToCart = (product) => {
        setCart(prev => {
            const existing = prev.find(item => item.id === product.id);
            if (existing) {
                return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
            }
            return [...prev, { ...product, quantity: 1 }];
        });
    };

    const updateQuantity = (id, newQty) => {
        if (newQty <= 0) return;
        setCart(prev => prev.map(item => item.id === id ? { ...item, quantity: newQty } : item));
    };

    const removeFromCart = (id) => {
        setCart(prev => prev.filter(item => item.id !== id));
    };

    // Calculations
    const subtotal = cart.reduce((acc, item) => acc + (parseFloat(item.sale_price) * parseFloat(item.quantity)), 0);

    const calculateDiscount = () => {
        if (discountType === 'percent') {
            return (subtotal * (parseFloat(discountValue) || 0)) / 100;
        }
        return parseFloat(discountValue) || 0;
    };

    const discountAmount = calculateDiscount();
    const totalAmount = Math.max(0, subtotal - discountAmount);

    // Sync Discount Inputs
    const handleDiscountChange = (type, value) => {
        setDiscountType(type);
        setDiscountValue(value);
    };

    // Checkout
    const handleCheckout = async () => {
        if (cart.length === 0) return alert("Cart is empty!");
        setIsCheckingOut(true);

        const payload = {
            customer_name: customerName,
            payment_method: paymentMethod,
            discount_amount: discountAmount,
            total_amount: totalAmount,
            items: cart.map(item => ({
                product_id: item.id,
                quantity: item.quantity
            }))
        };

        try {
            const { data: createdInvoice } = await invoiceApi.create(payload);

            setLastInvoice({
                ...payload,
                cart: [...cart],
                id: createdInvoice.invoice_number || createdInvoice.id || 'New',
                date: createdInvoice.created_at ? new Date(createdInvoice.created_at).toLocaleString() : new Date().toLocaleString()
            });

            // Trigger print
            setTimeout(() => {
                handlePrint();
                setCart([]);
                setCustomerName('');
                setDiscountValue(0);
                setIsCheckingOut(false);
            }, 500);

        } catch (error) {
            console.error("Checkout failed:", error);
            const msg = error.response?.data?.error || "Checkout Failed! Please try again.";
            alert(msg);
            setIsCheckingOut(false);
        }
    };

    return (
        <div className="flex h-[calc(100vh-80px)] overflow-hidden">
            {/* Left Side: Product Grid */}
            <div className="w-2/3 flex flex-col p-4 bg-gray-100 border-r">
                {/* Search */}
                <div className="mb-4 bg-white p-3 rounded shadow flex items-center gap-2">
                    <FaSearch className="text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search Brand or Design #..."
                        className="flex-1 outline-none text-lg"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        autoFocus
                    />
                </div>

                {/* Grid */}
                {/* Table */}
                <div className="flex-1 overflow-auto bg-white shadow rounded-lg relative">
                    <table className="min-w-full text-sm text-left">
                        <thead className="bg-gray-200 text-gray-700 font-bold sticky top-0 z-10 shadow-sm">
                            <tr>
                                <th className="py-3 px-4 whitespace-nowrap">Brand Name</th>
                                <th className="py-3 px-4 whitespace-nowrap">Volume / Version</th>
                                <th className="py-3 px-4 whitespace-nowrap text-center">Stock Level</th>
                                <th className="py-3 px-4 whitespace-nowrap text-right">Price</th>
                                <th className="py-3 px-4 whitespace-nowrap text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="p-8 text-center text-gray-500">Loading products...</td>
                                </tr>
                            ) : filteredProducts.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="p-8 text-center text-gray-500">No products found matching "{searchTerm}"</td>
                                </tr>
                            ) : (
                                filteredProducts.map((product, index) => {
                                    return (
                                        <tr
                                            key={product.id}
                                            onClick={() => product.stock_quantity > 0 && addToCart(product)}
                                            className={`
                                                transition duration-150 ease-in-out
                                                ${product.stock_quantity > 0 ? 'cursor-pointer hover:bg-blue-50 hover:text-blue-900' : 'cursor-not-allowed opacity-60 bg-gray-100'}
                                                ${index % 2 === 0 ? (product.stock_quantity > 0 ? 'bg-white' : '') : (product.stock_quantity > 0 ? 'bg-gray-50' : '')} 
                                            `}
                                        >
                                            <td className="py-3 px-4 font-medium">{product.brand_name}</td>
                                            <td className="py-3 px-4 text-gray-600">{product.design_number}</td>
                                            <td className="py-3 px-4 text-center">
                                                <span className={`px-2 py-1 rounded-full text-xs font-bold ${product.stock_quantity <= 0 ? 'bg-gray-200 text-gray-500' :
                                                        product.stock_quantity <= 10 ? 'bg-red-100 text-red-700' :
                                                            'bg-green-100 text-green-700'
                                                    }`}>
                                                    {product.stock_quantity <= 0 ? 'Out of Stock' : `${parseFloat(product.stock_quantity).toFixed(2)} left`}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 text-right font-bold text-gray-800">
                                                Rs {parseFloat(product.sale_price).toFixed(2)}
                                            </td>
                                            <td className="py-3 px-4 text-center">
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        if (product.stock_quantity > 0) addToCart(product);
                                                    }}
                                                    disabled={product.stock_quantity <= 0}
                                                    className={`text-xs px-3 py-1.5 rounded transition shadow-sm font-bold ${product.stock_quantity > 0
                                                            ? 'bg-blue-600 hover:bg-blue-700 text-white'
                                                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                                        }`}
                                                >
                                                    {product.stock_quantity > 0 ? 'Add' : 'N/A'}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Right Side: Cart */}
            <div className="w-1/3 flex flex-col bg-white shadow-xl relative z-10">
                <div className="bg-blue-600 text-white p-4 flex justify-between items-center shadow">
                    <h2 className="text-xl font-bold flex items-center gap-2"><FaShoppingCart /> Current Sale</h2>
                    <span className="bg-blue-800 px-3 py-1 rounded text-sm">{cart.length} Items</span>
                </div>

                {/* Cart Items */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {cart.length === 0 && <p className="text-gray-400 text-center mt-10">Empty Cart</p>}
                    {cart.map(item => (
                        <div key={item.id} className="flex justify-between items-center border-b pb-2">
                            <div className="w-1/3">
                                <p className="font-bold text-sm text-gray-800">{item.brand_name}</p>
                                <p className="text-xs text-gray-500">{item.design_number}</p>
                            </div>

                            {/* Quantity Control for Loose Fabric */}
                            <div className="flex items-center gap-2 w-1/3 justify-center">
                                <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="p-1 bg-gray-200 rounded hover:bg-gray-300"><FaMinus size={10} /></button>
                                <input
                                    type="number"
                                    value={item.quantity}
                                    onChange={(e) => updateQuantity(item.id, parseFloat(e.target.value))}
                                    className="w-12 text-center border rounded py-1 text-sm font-bold"
                                />
                                <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="p-1 bg-gray-200 rounded hover:bg-gray-300"><FaPlus size={10} /></button>
                            </div>

                            <div className="text-right w-1/3">
                                <p className="font-bold text-gray-800">{(item.sale_price * item.quantity).toFixed(0)}</p>
                                <button onClick={() => removeFromCart(item.id)} className="text-red-500 text-xs hover:underline flex items-center justify-end gap-1 mt-1"><FaTrash /> Remove</button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Checkout Section */}
                <div className="p-4 bg-gray-50 border-t space-y-3">
                    {/* Customer */}
                    <div className="flex gap-2">
                        <input
                            type="text"
                            placeholder="Customer Name"
                            className="w-full border p-2 rounded text-sm"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                        />
                        <select
                            className="border p-2 rounded text-sm"
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value)}
                        >
                            <option value="CASH">Cash</option>
                            <option value="CARD">Card</option>
                            <option value="CREDIT">Udhaar</option>
                        </select>
                    </div>

                    {/* Discount Logic */}
                    <div className="flex gap-2 items-center">
                        <div className="flex-1 relative">
                            <span className="absolute left-2 top-2 text-gray-500 text-xs">Disc %</span>
                            <input
                                type="number"
                                placeholder="0"
                                className="w-full pl-12 p-2 border rounded text-right font-mono"
                                value={discountType === 'percent' ? discountValue : (discountValue / subtotal * 100).toFixed(1)}
                                onChange={(e) => handleDiscountChange('percent', e.target.value)}
                                disabled={subtotal === 0}
                            />
                        </div>
                        <div className="flex-1 relative">
                            <span className="absolute left-2 top-2 text-gray-500 text-xs">Disc Rs</span>
                            <input
                                type="number"
                                placeholder="0"
                                className="w-full pl-12 p-2 border rounded text-right font-mono"
                                value={discountType === 'amount' ? discountValue : (subtotal * discountValue / 100).toFixed(0)}
                                onChange={(e) => handleDiscountChange('amount', e.target.value)}
                                disabled={subtotal === 0}
                            />
                        </div>
                    </div>

                    {/* Totals */}
                    <div className="space-y-1 text-sm border-t pt-2">
                        <div className="flex justify-between text-gray-600">
                            <span>Subtotal</span>
                            <span>Rs {subtotal.toFixed(0)}</span>
                        </div>
                        <div className="flex justify-between text-red-500">
                            <span>Discount</span>
                            <span>- Rs {discountAmount.toFixed(0)}</span>
                        </div>
                        <div className="flex justify-between text-xl font-bold text-gray-900 pt-2 border-t">
                            <span>Total</span>
                            <span>Rs {totalAmount.toFixed(0)}</span>
                        </div>
                    </div>

                    {/* Action */}
                    <button
                        onClick={handleCheckout}
                        disabled={isCheckingOut || cart.length === 0}
                        className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg shadow font-bold text-lg flex justify-center items-center gap-2 transition"
                    >
                        {isCheckingOut ? 'Processing...' : <><FaPrint /> Complete & Print</>}
                    </button>
                </div>
            </div>

            {/* Hidden Printable Invoice - Always Mounted to Ensure Ref Works */}
            <div style={{ display: 'none' }}>
                <Invoice
                    ref={componentRef}
                    cart={lastInvoice ? lastInvoice.cart : []}
                    customerName={lastInvoice ? lastInvoice.customer_name : ''}
                    total={lastInvoice ? lastInvoice.total_amount : 0}
                    discount={lastInvoice ? lastInvoice.discount_amount : 0}
                    invoiceId={lastInvoice ? lastInvoice.id : ''}
                    date={lastInvoice ? lastInvoice.date : ''}
                />
            </div>
        </div>
    );
};

export default POSPage;
