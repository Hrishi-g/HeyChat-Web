import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_BE_HTTP_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const csrfToken = document.cookie
    .split("; ")
    .find(c => c.startsWith("XSRF-TOKEN="))
    ?.split("=")[1];
  console.log("Axios instance loaded"); 
  console.log("csrfToken:", csrfToken);
  if (csrfToken) {
    config.headers["X-XSRF-TOKEN"] = csrfToken;
  }
  console.log("final headers:", config.headers);
  return config;
});

export default api;