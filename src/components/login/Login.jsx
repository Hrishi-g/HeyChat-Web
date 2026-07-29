import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../api/api";
import "../signup/Signup.css";

function Login() {
  const [form, setForm] = useState({
    mblNo: "",
    pass: ""
  });

  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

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

    setLoading(true);
    setError("");
    try {
      // Perform Login — Spring sets the fresh JWT and XSRF-TOKEN cookies
      const res = await api.post("/auth/login", form, {
        headers: {
          "X-Client-Type": "web"
        }
      });

      if (res.status === 200 || res.status === 201) {
        setSuccess(true);
        setTimeout(() => {
          navigate("/home");
        }, 1200);
      } else {
        setLoading(false);
      }
    } catch (err) {
      setLoading(false);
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
        <div className="password-input-wrapper">
          <input
            type={showPass ? "text" : "password"}
            name="pass"
            placeholder="Password"
            value={form.pass}
            onChange={handleChange}
          />
          <button
            type="button"
            className="password-toggle-btn"
            onClick={() => setShowPass(!showPass)}
          >
            {showPass ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8C9BA5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8C9BA5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            )}
          </button>
        </div>
        <span className="error_alert">{error}</span>
        <button type="submit" disabled={loading}>{loading ? "Logging in..." : "Login"}</button>
        <p className="redirect-link">
          Don't have an account? <Link to="/signup">Sign Up</Link>
        </p>
      </form>
    </div>
  );
}

export default Login;