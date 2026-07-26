import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_BE_HTTP_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
    console.log("Axios instance loaded");
  const csrfToken = document.cookie
    .split("; ")
    .find(c => c.startsWith("XSRF-TOKEN="))
    ?.split("=")[1];

  if (csrfToken) {
    config.headers["X-XSRF-TOKEN"] = csrfToken;
  }

  return config;
});

export default api;