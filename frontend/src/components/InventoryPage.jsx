import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { FaPlus, FaSearch } from 'react-icons/fa';
import AddStockModal from '../components/AddStockModal';

const InventoryPage = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false); // <--- NEW STATE

    // Fetch data from Django
    const fetchProducts = async () => {
        try {
            const response = await axios.get('http://127.0.0.1:8000/api/products/');
            setProducts(response.data);
            setLoading(false);
        } catch (error) {
            console.error("Error fetching stock:", error);
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    return (
        <div className="p-6 max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-gray-800">📦 Stock Inventory</h1>

                {/* BUTTON NOW WORKS */}
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="bg-blue-600 text-white px-4 py-2 rounded flex items-center gap-2 hover:bg-blue-700 transition"
                >
                    <FaPlus /> Add New Stock
                </button>
            </div>

            <div className="bg-white p-4 rounded shadow-sm mb-6 flex gap-2">
                <div className="relative flex-1">
                    <FaSearch className="absolute left-3 top-3 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search by Design Number..."
                        className="w-full pl-10 pr-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </div>
            </div>

            <div className="bg-white shadow rounded-lg overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-gray-100 text-gray-600 uppercase text-sm font-semibold">
                        <tr>
                            <th className="p-4">Design #</th>
                            <th className="p-4">Brand</th>
                            <th className="p-4">Fabric</th>
                            <th className="p-4">Price</th>
                            <th className="p-4">Stock</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {loading ? (
                            <tr><td colSpan="5" className="p-4 text-center">Loading...</td></tr>
                        ) : products.map((product) => (
                            <tr key={product.id} className="hover:bg-gray-50">
                                <td className="p-4 font-bold text-gray-800">{product.design_number}</td>
                                <td className="p-4 text-blue-600">{product.brand_name}</td>
                                <td className="p-4">{product.fabric_type}</td>
                                <td className="p-4">Rs. {product.sale_price}</td>
                                <td className="p-4">
                                    <span className={`px-2 py-1 rounded text-xs font-bold ${product.stock_quantity < 5 ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'
                                        }`}>
                                        {product.stock_quantity}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* RENDER THE MODAL HERE */}
            <AddStockModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSuccess={fetchProducts}
            />
        </div>
    );
};

export default InventoryPage;