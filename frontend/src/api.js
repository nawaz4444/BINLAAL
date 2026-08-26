import axios from 'axios';

// Base API configuration
// In development: uses VITE_API_URL from .env.local (defaults to localhost)
// In production: uses VITE_API_URL set during build (Railway backend URL)
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/',
    headers: {
        'Content-Type': 'application/json',
    },
});

// Brands Service
export const brandApi = {
    getAll: () => api.get('brands/'),
    create: (data) => api.post('brands/', data),
};

// Products Service
export const productApi = {
    getAll: () => api.get('products/'),
    create: (data) => api.post('products/', data),
    update: (id, data) => api.put(`products/${id}/`, data),
    delete: (id) => api.delete(`products/${id}/`),
};

// Suppliers Service
export const supplierApi = {
    getAll: () => api.get('suppliers/'),
    create: (data) => api.post('suppliers/', data),
    addTransaction: (id, data) => api.post(`suppliers/${id}/add_transaction/`, data),
    getLedger: (id) => api.get(`suppliers/${id}/ledger/`), // Assuming an endpoint exists or we use transaction history
};

// Invoices (Sales) Service
export const invoiceApi = {
    getAll: () => api.get('invoices/'),
    create: (data) => api.post('invoices/', data),
    markAsPaid: (id) => api.post(`invoices/${id}/mark_as_paid/`),
    markAsReturned: (id) => api.post(`invoices/${id}/mark_as_returned/`),
};

// Reports Service
export const reportApi = {
    getZakat: () => api.get('reports/zakat/'),
    getSummary: () => api.get('reports/summary/'),
};

// Expense Service
export const expenseApi = {
    getAll: () => api.get('expenses/'),
    create: (data) => api.post('expenses/', data),
    delete: (id) => api.delete(`expenses/${id}/`),
};

// Return & Exchange Service
export const returnExchangeApi = {
    processReturn: (data) => api.post('return-exchange/process_return/', data),
    processExchange: (data) => api.post('return-exchange/process_exchange/', data),
};

export default api;
