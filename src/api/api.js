import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_BE_HTTP_URL,
    withCredentials: true,
    // xsrfCookieName: "XSRF-TOKEN", 
    // xsrfHeaderName: "X-XSRF-TOKEN"
});

// const getCsrfTokenFromCookie = () => {
//     const match = document.cookie.match(new RegExp('(^| )XSRF-TOKEN=([^;]+)'));
//     if (match) {
//         return decodeURIComponent(match[2]);
//     }
//     return null;
// };

// api.interceptors.request.use((config) => {
//     const method = config.method?.toLowerCase();
//     const isStateChanging = ["post", "put", "delete", "patch"].includes(method);

//     if (isStateChanging) {
//         const token = getCsrfTokenFromCookie();
//         if (token) {
//             config.headers["X-XSRF-TOKEN"] = token;
//         }
//     }

//     return config;
// }, (error) => {
//     return Promise.reject(error);
// });

export default api;