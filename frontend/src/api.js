import axios from 'axios';

// Base API configuration
// Uses relative URL — works for both local dev (via vite proxy) and production (same domain on cPanel)
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api/',
    headers: {
        'Content-Type': 'application/json',
    },
});

const TOKEN_KEY = 'binlaal_token';

// Attach the saved auth token to every request.
api.interceptors.request.use((config) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
        config.headers.Authorization = `Token ${token}`;
    }
    return config;
});

// If the token is missing/expired, bounce to the login page.
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            localStorage.removeItem(TOKEN_KEY);
            if (window.location.pathname !== '/login') {
                window.location.assign('/login');
            }
        }
        return Promise.reject(error);
    }
);

// Auth Service
export const authApi = {
    login: (username, password) => api.post('login/', { username, password }),
    logout: () => api.post('logout/'),
    me: () => api.get('me/'),
    getToken: () => localStorage.getItem(TOKEN_KEY),
    setToken: (t) => localStorage.setItem(TOKEN_KEY, t),
    clearToken: () => localStorage.removeItem(TOKEN_KEY),
    isLoggedIn: () => !!localStorage.getItem(TOKEN_KEY),
};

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
