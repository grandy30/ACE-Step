import axios from 'axios';

const API_URL = 'http://localhost:3001';

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const login = (email, password) => {
  return api.post('/login', { email, password });
};

export const register = (username, email, password) => {
  return api.post('/register', { username, email, password });
};

export const getContent = () => {
  return api.get('/content');
};

export const createCheckoutSession = () => {
  return api.post('/create-checkout-session');
};

export default api;
