import React, { useRef } from 'react';
import { FaPrint, FaTimes } from 'react-icons/fa';
import { useReactToPrint } from 'react-to-print';

const InvoiceModal = ({ isOpen, onClose, invoice }) => {
    const componentRef = useRef();

    const handlePrint = useReactToPrint({
        contentRef: componentRef,
    });

    if (!isOpen || !invoice) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-50 no-print">
            <div className="bg-white w-[800px] max-h-[90vh] overflow-y-auto rounded-xl shadow-2xl flex flex-col">

                {/* Modal Header */}
                <div className="p-4 border-b flex justify-between items-center bg-gray-50 rounded-t-xl">
                    <h3 className="font-bold text-gray-700 uppercase tracking-wider text-sm">Invoice Preview</h3>
                    <div className="flex gap-2">
                        <button
                            onClick={() => handlePrint()}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-bold transition shadow-md"
                        >
                            <FaPrint /> Print Invoice
                        </button>
                        <button
                            onClick={onClose}
                            className="bg-gray-200 hover:bg-gray-300 text-gray-600 px-4 py-2 rounded-lg"
                        >
                            <FaTimes />
                        </button>
                    </div>
                </div>

                {/* Printable Area */}
                <div ref={componentRef} className="p-12 printable-area bg-white text-black min-h-[500px]" id="invoice-content">
                    {/* Invoice Header */}
                    <div className="flex justify-between items-start mb-10">
                        <div className="flex-1">
                            <h1 className="text-4xl font-extrabold tracking-tighter text-blue-900 italic">BIN LAAL COLLECTION</h1>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">A SIGN OF SUSTAINABLE CHOICES</p>
                            <div className="mt-4 text-xs text-gray-500 leading-relaxed font-medium">
                                <p>Shop # G-92-93, Midway Centrum,</p>
                                <p>6th Road, Rawalpindi.</p>
                                <p className="mt-1">Phone: +92 312 9840883</p>
                                <p>Email: binlaalcollection@gmail.com</p>
                                <p>Web: www.binlaalcollection.com</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <h2 className="text-2xl font-bold text-gray-800 uppercase">Invoice</h2>
                            <p className="text-gray-500 font-mono text-sm">#{invoice.invoice_number}</p>
                            <p className="text-gray-500 text-xs mt-1">{new Date(invoice.created_at || Date.now()).toLocaleDateString()}</p>
                        </div>
                    </div>

                    {/* Customer & Info */}
                    <div className="grid grid-cols-2 gap-10 mb-10">
                        <div>
                            <h3 className="text-xs font-bold text-gray-400 uppercase mb-2">Billed To:</h3>
                            <div className="text-lg font-bold text-gray-800">{invoice.customer_name}</div>
                            <div className="text-gray-600 text-sm whitespace-pre-wrap">{invoice.customer_address}</div>
                            <div className="text-gray-600 text-sm mt-1">{invoice.phone}</div>
                        </div>
                        <div className="text-right">
                            <h3 className="text-xs font-bold text-gray-400 uppercase mb-2">Shipping Via:</h3>
                            <div className="font-bold text-gray-800">{invoice.courier_name || 'Standard Shipping'}</div>
                            <div className="text-gray-600 text-sm">Tracking: {invoice.tracking_number || 'N/A'}</div>
                            <div className="mt-4">
                                <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase border ${invoice.payment_status === 'PAID' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-orange-50 border-orange-200 text-orange-700'
                                    }`}>
                                    {invoice.payment_status}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Items Table */}
                    <table className="w-full text-left border-collapse mb-10">
                        <thead>
                            <tr className="border-b-2 border-gray-100">
                                <th className="py-4 text-xs font-bold text-gray-400 uppercase">Item Description</th>
                                <th className="py-4 text-xs font-bold text-gray-400 uppercase text-center">Qty</th>
                                <th className="py-4 text-xs font-bold text-gray-400 uppercase text-right">Price</th>
                                <th className="py-4 text-xs font-bold text-gray-400 uppercase text-right">Total</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {invoice.items?.map((item, idx) => (
                                <tr key={idx}>
                                    <td className="py-4">
                                        <div className="font-bold text-gray-800">{item.product_brand || 'Product'}</div>
                                        <div className="text-xs text-gray-500">{item.product_name}</div>
                                    </td>
                                    <td className="py-4 text-center font-mono">{parseFloat(item.quantity).toFixed(2)}</td>
                                    <td className="py-4 text-right font-mono">Rs {parseFloat(item.price_at_sale).toLocaleString()}</td>
                                    <td className="py-4 text-right font-bold font-mono">
                                        Rs {(parseFloat(item.quantity) * parseFloat(item.price_at_sale)).toLocaleString()}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {/* Summary */}
                    <div className="flex justify-end">
                        <div className="w-64 space-y-3">
                            <div className="flex justify-between text-gray-600">
                                <span>Subtotal</span>
                                <span className="font-mono">Rs {parseFloat(invoice.total_amount).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-gray-600 border-b pb-3">
                                <span>Discount</span>
                                <span className="font-mono">-Rs {parseFloat(invoice.discount_amount || 0).toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-2xl font-bold text-blue-900 pt-2">
                                <span>Grand Total</span>
                                <span className="font-mono decoration-double underline">
                                    Rs {(parseFloat(invoice.total_amount) - parseFloat(invoice.discount_amount || 0)).toLocaleString()}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="mt-20 border-t pt-10 text-center text-gray-400 text-[10px] space-y-1">
                        <p className="text-sm font-bold text-gray-600">Thank you for shopping with BIN LAAL COLLECTION!</p>
                        <p>Follow us on Tiktok, FB, Insta, YT: @binlaalcollection</p>
                        <p className="mt-4">This is a computer generated invoice and does not require a signature.</p>
                        <p className="italic opacity-50">Powered by Bin Laal Collection POS</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default InvoiceModal;
