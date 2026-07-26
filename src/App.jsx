import { BrowserRouter, Routes, Route } from "react-router-dom";
import Signup from './components/signup/Signup'
import Login from './components/login/Login'
import Home from './components/home/Home';
import { useEffect } from "react";

function App() {

  useEffect(() => {
    const initCsrf = async () => {
      try {
        const res = await api.get("/csrf");
        if (res.data?.token) {
          setCsrfToken(res.data.token);
        }
      } catch (err) {
        console.warn("Could not initialize CSRF token on startup:", err);
      }
    };

    initCsrf();
  }, []);

  return (
    <>
     <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/home" element={<Home />} />
      </Routes>
    </BrowserRouter>
    </>
  )
}

export default App
