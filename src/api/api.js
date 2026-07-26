import axios from "axios";

let csrfToken = null;

export const setCsrfToken = (token) => {
    csrfToken = token;
};

const api = axios.create({
  baseURL: import.meta.env.VITE_BE_HTTP_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (csrfToken) {
    config.headers["X-XSRF-TOKEN"] = csrfToken;
  }
  console.log("final headers:", config.headers);
  return config;
});

export default api;