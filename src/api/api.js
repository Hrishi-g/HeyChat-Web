import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_BE_HTTP_URL,
    withCredentials: true,
});

// Always extracts the latest XSRF-TOKEN stored in browser cookies
function getCsrfTokenFromCookie() {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; XSRF-TOKEN=`);
    if (parts.length === 2) {
        return decodeURIComponent(parts.pop().split(';').shift());
    }
    return null;
}

api.interceptors.request.use((config) => {
    const method = config.method?.toLowerCase();
    const isStateChanging = ["post", "put", "delete", "patch"].includes(method);

    if (isStateChanging) {
        const token = getCsrfTokenFromCookie();
        if (token) {
            config.headers["X-XSRF-TOKEN"] = token;
        }
    }

    return config;
}, (error) => {
    return Promise.reject(error);
});

export default api;