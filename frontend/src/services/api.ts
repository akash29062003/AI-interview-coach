import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:8000/api',
});

// Request interceptor to automatically attach JWT token if present
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default API;
