import React, { useEffect, useState } from 'react';
import { FaPlus, FaSearch, FaEdit, FaTrash, FaBoxOpen } from 'react-icons/fa';
import { productApi } from '../api';
import AddStockModal from '../components/AddStockModal';

const InventoryPage = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    const [selectedProduct, setSelectedProduct] = useState(null);

    // Fetch data from Django when page loads
    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        setLoading(true);
        try {
            const { data } = await productApi.getAll();
            setProducts(data);
            setLoading(false);
        } catch (error) {
            console.error("Error fetching stock:", error);
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm("Are you sure you want to delete this product?")) {
            try {
                await productApi.delete(id);
                setProducts(prev => prev.filter(p => p.id !== id));
            } catch (error) {
                console.error("Failed to delete", error);
                alert("Failed to delete product");
            }
        }
    };

    const handleEdit = (product) => {
        setSelectedProduct(product);
        setIsAddModalOpen(true);
    };

    const openAddModal = () => {
        setSelectedProduct(null);
        setIsAddModalOpen(true);
    };

    // Filter Logic
    const filteredProducts = products.filter(p =>
        (p.design_number?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (p.brand_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (p.fabric_type?.toLowerCase() || '').includes(searchTerm.toLowerCase())
    );

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex items-center gap-4">
                    <div className="bg-blue-100 p-3 rounded-xl text-blue-600">
                        <FaBoxOpen size={28} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800">Inventory Management</h1>
                        <p className="text-gray-500 text-sm">Track and manage your fabric stock</p>
                    </div>
                </div>
                <button
                    onClick={openAddModal}
                    className="mt-4 md:mt-0 bg-blue-600 text-white px-6 py-3 rounded-xl font-bold shadow-lg hover:bg-blue-700 hover:shadow-xl transition flex items-center gap-2 transform active:scale-95"
                >
                    <FaPlus /> Add New Stock
                </button>
            </div>

            {/* Search Bar */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex gap-2 items-center">
                <FaSearch className="text-gray-400 ml-2" />
                <input
                    type="text"
                    placeholder="Search by Design #, Brand, or Fabric..."
                    className="w-full px-4 py-2 text-lg focus:outline-none placeholder-gray-400"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            {/* Stock Table */}
            <div className="bg-white shadow-lg rounded-2xl overflow-hidden border border-gray-100">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead className="bg-gray-50 text-gray-600 uppercase text-xs font-bold tracking-wider">
                            <tr>
                                <th className="p-5 border-b">Design #</th>
                                <th className="p-5 border-b">Brand</th>
                                <th className="p-5 border-b">Fabric / Vol</th>
                                <th className="p-5 border-b text-right">Sale Price</th>
                                <th className="p-5 border-b text-center">Stock Status</th>
                                <th className="p-5 border-b text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr><td colSpan="6" className="p-10 text-center text-gray-500 animate-pulse">Loading inventory data...</td></tr>
                            ) : filteredProducts.length === 0 ? (
                                <tr><td colSpan="6" className="p-10 text-center text-gray-400">No products found. Add some stock!</td></tr>
                            ) : filteredProducts.map((product) => (
                                <tr key={product.id} className="hover:bg-blue-50 transition duration-150">
                                    <td className="p-5 font-bold text-gray-800 whitespace-nowrap">{product.design_number}</td>
                                    <td className="p-5 text-blue-600 font-medium">{product.brand_name || '-'}</td>
                                    <td className="p-5 text-gray-600 text-sm">
                                        <div className="font-semibold">{product.fabric_type}</div>
                                        <div className="text-xs text-gray-400">{product.volume}</div>
                                    </td>
                                    <td className="p-5 text-right font-mono text-gray-700">Rs {parseFloat(product.sale_price).toLocaleString()}</td>
                                    <td className="p-5 text-center">
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold shadow-sm inline-flex items-center gap-1 ${product.stock_quantity < 5
                                            ? 'bg-red-100 text-red-700 border border-red-200'
                                            : 'bg-green-100 text-green-700 border border-green-200'
                                            }`}>
                                            <span className={`w-2 h-2 rounded-full ${product.stock_quantity < 5 ? 'bg-red-500' : 'bg-green-500'}`}></span>
                                            {parseFloat(product.stock_quantity)} {product.stock_quantity % 1 !== 0 ? 'Mtr' : 'Pcs'}
                                        </span>
                                    </td>
                                    <td className="p-5 flex justify-center gap-3">
                                        <button
                                            onClick={() => handleEdit(product)}
                                            className="text-blue-500 hover:text-blue-700 hover:bg-blue-100 p-2 rounded-full transition"
                                            title="Edit"
                                        >
                                            <FaEdit />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(product.id)}
                                            className="text-red-400 hover:text-red-700 hover:bg-red-100 p-2 rounded-full transition"
                                            title="Delete"
                                        >
                                            <FaTrash />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal */}
            <AddStockModal
                isOpen={isAddModalOpen}
                onClose={() => {
                    setIsAddModalOpen(false);
                    setSelectedProduct(null);
                }}
                onSuccess={fetchProducts}
                productToEdit={selectedProduct}
            />
        </div>
    );
};

export default InventoryPage;