import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_BE_HTTP_URL,
    withCredentials: true,
    xsrfCookieName: "XSRF-TOKEN",
    xsrfHeaderName: "X-XSRF-TOKEN",
});

let csrfToken = "";

export function setCsrfToken(token) {
    csrfToken = token;
}

api.interceptors.request.use((config) => {

    // const csrfToken = document.cookie
    //     .split("; ")
    //     .find(row => row.startsWith("XSRF-TOKEN="))
    //     ?.split("=")[1];


    if (csrfToken) {
        config.headers["X-XSRF-TOKEN"] = csrfToken;
    }

    console.log("CSRF Cookie:", csrfToken);
    console.log("Headers:", config.headers);

    return config;
});


export default api;