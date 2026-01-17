import React, { useState, useEffect } from 'react';
import { FaTimes, FaSave, FaPlus } from 'react-icons/fa';
import { productApi, brandApi } from '../api';

const AddStockModal = ({ isOpen, onClose, onSuccess, productToEdit }) => {
    const [brands, setBrands] = useState([]);
    const [newBrandName, setNewBrandName] = useState('');
    const [isAddingBrand, setIsAddingBrand] = useState(false);

    const [formData, setFormData] = useState({
        brand: '',
        design_number: '',
        fabric_type: '',
        volume: '',
        purchase_price: '',
        sale_price: '',
        stock_quantity: ''
    });

    // Fetch brands / Populate Data when modal opens
    useEffect(() => {
        if (isOpen) {
            loadBrands();
            if (productToEdit) {
                setFormData({
                    brand: productToEdit.brand,
                    design_number: productToEdit.design_number,
                    fabric_type: productToEdit.fabric_type,
                    volume: productToEdit.volume || '',
                    purchase_price: productToEdit.purchase_price,
                    sale_price: productToEdit.sale_price,
                    stock_quantity: productToEdit.stock_quantity
                });
            } else {
                setFormData({
                    brand: '', design_number: '', fabric_type: '', volume: '',
                    purchase_price: '', sale_price: '', stock_quantity: ''
                });
            }
        }
    }, [isOpen, productToEdit]);

    const loadBrands = async () => {
        try {
            const { data } = await brandApi.getAll();
            setBrands(data);
        } catch (err) {
            console.error("Error loading brands", err);
        }
    };

    const handleCreateBrand = async () => {
        if (!newBrandName) return;
        try {
            const { data } = await brandApi.create({ name: newBrandName });
            setBrands([...brands, data]);
            setFormData({ ...formData, brand: data.id });
            setIsAddingBrand(false);
            setNewBrandName('');
        } catch (error) {
            alert("Failed to create brand. It might already exist.");
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (productToEdit) {
                await productApi.update(productToEdit.id, formData);
                alert("Stock Updated Successfully!");
            } else {
                await productApi.create(formData);
                alert("Stock Added Successfully!");
            }
            onSuccess(); // Refresh the table
            onClose();   // Close modal
            // Reset is handled by useEffect on next open or manual reset here if strictly needed
        } catch (error) {
            console.error(error);
            const msg = error.response?.data ? JSON.stringify(error.response.data) : "Failed to save stock";
            alert("Error: " + msg);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex justify-center items-center z-50 transition-opacity">
            <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl transform transition-all scale-100">
                {/* Header */}
                <div className="flex justify-between items-center p-6 border-b">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-800">{productToEdit ? 'Edit Inventory' : 'Add New Inventory'}</h2>
                        <p className="text-sm text-gray-500">{productToEdit ? 'Update product details' : 'Enter product details below'}</p>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-red-500 transition">
                        <FaTimes size={24} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* Brand Selection with Inline Add */}
                    <div className="space-y-1">
                        <label className="block text-sm font-semibold text-gray-700">Brand</label>
                        <div className="flex gap-2">
                            {isAddingBrand ? (
                                <div className="flex flex-1 gap-2 animate-fadeIn">
                                    <input
                                        type="text"
                                        placeholder="Enter New Brand Name"
                                        className="flex-1 border border-blue-300 rounded-lg px-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        value={newBrandName}
                                        onChange={(e) => setNewBrandName(e.target.value)}
                                        autoFocus
                                    />
                                    <button
                                        type="button"
                                        onClick={handleCreateBrand}
                                        className="bg-green-600 text-white px-3 rounded-lg hover:bg-green-700 font-medium"
                                    >
                                        Save
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsAddingBrand(false)}
                                        className="text-gray-500 hover:text-gray-700 px-2"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            ) : (
                                <select
                                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    required
                                    value={formData.brand}
                                    onChange={e => setFormData({ ...formData, brand: e.target.value })}
                                >
                                    <option value="">Select Brand</option>
                                    {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                                </select>
                            )}

                            {!isAddingBrand && (
                                <button
                                    type="button"
                                    onClick={() => setIsAddingBrand(true)}
                                    className="bg-gray-100 text-blue-600 px-3 rounded-lg hover:bg-blue-50 border border-blue-200 transition"
                                    title="Add New Brand"
                                >
                                    <FaPlus />
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700">Design Number</label>
                            <input type="text" className="w-full border border-gray-300 rounded-lg px-3 py-2 mt-1 focus:ring-2 focus:ring-blue-500 outline-none" required
                                placeholder="e.g. VOL-1-001"
                                value={formData.design_number}
                                onChange={e => setFormData({ ...formData, design_number: e.target.value })} />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700">Fabric Type</label>
                            <input type="text" className="w-full border border-gray-300 rounded-lg px-3 py-2 mt-1 focus:ring-2 focus:ring-blue-500 outline-none" required
                                placeholder="e.g. Lawn"
                                value={formData.fabric_type}
                                onChange={e => setFormData({ ...formData, fabric_type: e.target.value })} />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700">Volume (Optional)</label>
                            <input type="text" className="w-full border border-gray-300 rounded-lg px-3 py-2 mt-1 focus:ring-2 focus:ring-blue-500 outline-none"
                                placeholder="e.g. Vol 5"
                                value={formData.volume}
                                onChange={e => setFormData({ ...formData, volume: e.target.value })} />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg border">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700">Cost Price (Purchase)</label>
                            <div className="relative mt-1">
                                <span className="absolute left-3 top-2 text-gray-500">Rs</span>
                                <input type="number" className="w-full pl-8 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 outline-none" required
                                    value={formData.purchase_price}
                                    onChange={e => setFormData({ ...formData, purchase_price: e.target.value })} />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-gray-700">Sale Price</label>
                            <div className="relative mt-1">
                                <span className="absolute left-3 top-2 text-gray-500">Rs</span>
                                <input type="number" className="w-full pl-8 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-500 outline-none" required
                                    value={formData.sale_price}
                                    onChange={e => setFormData({ ...formData, sale_price: e.target.value })} />
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700">Current Stock Quantity</label>
                        <input type="number" step="0.01" className="w-full border border-gray-300 rounded-lg px-3 py-2 mt-1 focus:ring-2 focus:ring-blue-500 outline-none" required
                            placeholder="Number of Suits or Meters"
                            value={formData.stock_quantity}
                            onChange={e => setFormData({ ...formData, stock_quantity: e.target.value })} />
                        <p className="text-xs text-gray-400 mt-1">Allowed decimals for loose fabric (e.g. 5.5)</p>
                    </div>

                    <div className="pt-4 flex justify-end gap-3">
                        <button type="button" onClick={onClose} className="px-5 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition">
                            Cancel
                        </button>
                        <button type="submit" className="px-6 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-bold rounded-lg shadow hover:shadow-lg hover:from-blue-700 hover:to-blue-800 transition flex items-center gap-2">
                            <FaSave /> {productToEdit ? 'Update Product' : 'Save Product'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AddStockModal;