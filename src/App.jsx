import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Signup from './components/signup/Signup';
import Login from './components/login/Login';
import Home from './components/home/Home';
import api, { setCsrfToken } from "./api/api"; // 1. Added missing imports

function App() {
  const [isCsrfReady, setIsCsrfReady] = useState(false);

  useEffect(() => {
    const initCsrf = async () => {
      try {
        const res = await api.get("/csrf");
        if (res.data?.token) {
          setCsrfToken(res.data.token);
        }
      } catch (err) {
        console.warn("Could not initialize CSRF token on startup:", err);
      } finally {
        setIsCsrfReady(true); // 2. Signal that CSRF initialization finished
      }
    };

    initCsrf();
  }, []);

  // Prevent routing until CSRF handshake completes
  if (!isCsrfReady) {
    return <div className="loading-spinner">Loading...</div>;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/home" element={<Home />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;