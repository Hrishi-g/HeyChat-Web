import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_BE_HTTP_URL,
    withCredentials: true,
    timeout: 15000,
    // xsrfCookieName: "XSRF-TOKEN", 
    // xsrfHeaderName: "X-XSRF-TOKEN"
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});

export default api;