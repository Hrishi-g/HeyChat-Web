import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { setCsrfToken } from "../../api/api";
import "../signup/Signup.css";

function Login() {
  const [form, setForm] = useState({
    mblNo: "",
    pass: ""
  });

  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    const updatedForm = {
      ...form,
      [e.target.name]: e.target.value
    };
    setForm(updatedForm);

    if (updatedForm.mblNo === "" || updatedForm.pass === "") {
      setError("Please fill all the fields");
      return;
    }
    if (updatedForm.pass.length < 8) {
      setError("Password must be at least 8 characters long");
      return;
    }
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.mblNo || !form.pass) {
      setError("Please fill all the fields");
      return;
    }

    try {
      // 1. Perform Login
      const res = await api.post("/auth/login", form, {
        headers: {
          "X-Client-Type": "web"
        }
      });

      if (res.status === 200 || res.status === 201) {
        // 2. Fetch CSRF Token immediately after login
        try {
          const csrfRes = await api.get("/auth/csrf");
          if (csrfRes.data?.token) {
            setCsrfToken(csrfRes.data.token);
          }
        } catch (csrfErr) {
          console.warn("Could not fetch CSRF token after login:", csrfErr);
        }

        setSuccess(true);
        setTimeout(() => {
          navigate("/home");
        }, 1200);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Login failed");
    }
  };

  return (
    <div className="signup-container">
      <form onSubmit={handleSubmit} className="signup-card">
        {success && (
          <div className="success-overlay">
            <div className="checkmark-wrapper">
              <svg className="checkmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
                <circle className="checkmark__circle" cx="26" cy="26" r="25" fill="none"/>
                <path className="checkmark__check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
              </svg>
            </div>
          </div>
        )}
        <h2>Login to your Account</h2>
        <input
          name="mblNo"
          type="number"
          placeholder="Mobile Number"
          value={form.mblNo}
          onChange={handleChange}
        />
        <input
          type="password"
          name="pass"
          placeholder="Password"
          value={form.pass}
          onChange={handleChange}
        />
        <span className="error_alert">{error}</span>
        <button type="submit">Login</button>
        <p className="redirect-link">
          Don't have an account? <Link to="/signup">Sign Up</Link>
        </p>
      </form>
    </div>
  );
}

export default Login;