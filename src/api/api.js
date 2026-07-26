import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_BE_HTTP_URL,
    withCredentials: true,
    xsrfCookieName: "XSRF-TOKEN",
    xsrfHeaderName: "X-XSRF-TOKEN",
});

let inMemoryCsrfToken = "";

export function setCsrfToken(token) {
    inMemoryCsrfToken = token;
}

function getCsrfFromCookie() {
    const match = document.cookie.match(new RegExp("(^| )XSRF-TOKEN=([^;]+)"));
    return match ? decodeURIComponent(match[2]) : null;
}

api.interceptors.request.use((config) => {
    const method = config.method?.toLowerCase();
    const isStateChanging = ["post", "put", "delete", "patch"].includes(method);

    if (isStateChanging) {
        // Use in-memory token first; fall back to cookie on page refresh
        const token = inMemoryCsrfToken || getCsrfFromCookie();
        if (token) {
            config.headers["X-XSRF-TOKEN"] = token;
        }
    }

    return config;
}, (error) => {
    return Promise.reject(error);
});

export default api;