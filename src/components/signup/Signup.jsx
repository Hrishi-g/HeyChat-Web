import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../api/api";
import "./Signup.css"

function Signup() {

  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    mblNo: "",
    pass: "",
    confirmPass:""
  });

  const [error,setError] = useState("");
  const [success,setSuccess] = useState(false);
  const [loading,setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  // OTP Verification flow states
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleChange = (e) => {
    const updatedForm = {
      ...form,
      [e.target.name]: e.target.value
    };
    setForm(updatedForm);

    if(updatedForm.name === "" || updatedForm.email === "" || updatedForm.mblNo === "" || updatedForm.pass === "" || updatedForm.confirmPass === ""){
      setError("Please fill all the fields")
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(updatedForm.email)) {
      setError("Please enter a valid email address");
      return;
    }
    if (updatedForm.pass !== updatedForm.confirmPass) {
      setError("Password and confirm password should be same");
      return;
    }
    if(updatedForm.pass.length<8){
      setError("Password must be at least 8 characters long");
      return;
    }
    setError("");
  };


  const handleSendOtp = async(e) => {
    e.preventDefault();

    if (
      form.name === "" ||
      form.email === "" ||
      form.mblNo === "" ||
      form.pass === "" ||
      form.confirmPass === ""
    ) {
      setError("Please fill all the fields");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email)) {
      setError("Please enter a valid email address");
      return;
    }

    if (form.pass !== form.confirmPass) {
      setError("Password and confirm password should be same");
      return;
    }

    setLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      const res = await api.post("/auth/signup", form);
      let msg = "OTP sent successfully";
      if (typeof res.data === "string") {
        if (res.data.startsWith("OTP_ACTIVE:")) {
          msg = res.data.split("OTP_ACTIVE:")[1];
        } else if (res.data.includes("Email: ")) {
          const email = res.data.split("Email: ")[1];
          msg = `OTP sent successfully on registered email: ${email}`;
        } else {
          msg = res.data;
        }
      }
      setSuccessMsg(msg);
      setOtpSent(true);
      setLoading(false);
    } catch (error) {
      setLoading(false);
      const errorMsg = typeof error.response?.data === "string" 
        ? error.response.data 
        : (error.response?.data?.message || error.message);
      setError(errorMsg);
    }
  };

  const handleVerifyOtp = async(e) => {
    e.preventDefault();

    if (!otp) {
      setError("Please enter the OTP");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await api.post("/auth/verify-signup", {
        mblNo: form.mblNo,
        otp: otp
      });

      if (res.status === 200 || res.status === 201) {
        setSuccess(true);
        setTimeout(() => {
          navigate("/");
        }, 1200);
      } else {
        setLoading(false);
      }
    } catch (error) {
      setLoading(false);
      const errorMsg = typeof error.response?.data === "string" 
        ? error.response.data 
        : (error.response?.data?.message || error.message);
      setError(errorMsg);
    }
  };

  return (
    <div className="signup-container">
      <form onSubmit={otpSent ? handleVerifyOtp : handleSendOtp} className="signup-card">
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
        <div className="auth-brand-header">
          <img src="/logo.png" alt="Sampark Logo" className="auth-logo" />
          <h1 className="auth-brand-name">Sampark</h1>
        </div>
        <h2>Create Account</h2>
        {successMsg && !otpSent && <div className="success-message">{successMsg}</div>}
        <input
          name="name"
          placeholder="Name"
          value={form.name}
          onChange={handleChange}
          disabled={otpSent}
        />
        <input
          name="email"
          type="email"
          placeholder="Email Address"
          value={form.email}
          onChange={handleChange}
          disabled={otpSent}
        />
        <input
          name="mblNo"
          type="number"
          placeholder="Mobile Number"
          value={form.mblNo}
          onChange={handleChange}
          disabled={otpSent}
        />
        <div className="password-input-wrapper">
          <input
            type={showPass ? "text" : "password"}
            name="pass"
            placeholder="Password"
            value={form.pass}
            onChange={handleChange}
            disabled={otpSent}
          />
          <button
            type="button"
            className="password-toggle-btn"
            onClick={() => setShowPass(!showPass)}
            disabled={otpSent}
          >
            {showPass ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8C9BA5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8C9BA5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            )}
          </button>
        </div>
        <div className="password-input-wrapper">
          <input
            type={showConfirmPass ? "text" : "password"}
            name="confirmPass"
            placeholder="Confirm Password"
            value={form.confirmPass}
            onChange={handleChange}
            disabled={otpSent}
          />
          <button
            type="button"
            className="password-toggle-btn"
            onClick={() => setShowConfirmPass(!showConfirmPass)}
            disabled={otpSent}
          >
            {showConfirmPass ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8C9BA5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8C9BA5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            )}
          </button>
        </div>
        
        {otpSent && (
          <div className="otp-container">
            {successMsg && <div className="success-message">{successMsg}</div>}
            <input
              type="text"
              placeholder="Enter OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              maxLength={6}
            />
          </div>
        )}

        <span className="error_alert">{error}</span>
        
        {otpSent ? (
          <button type="submit" disabled={loading}>
            {loading ? "Verifying..." : "Confirm"}
          </button>
        ) : (
          <button type="submit" disabled={loading}>
            {loading ? "Signing up..." : "Signup"}
          </button>
        )}
        
        <p className="redirect-link">
          Already have an account? <Link to="/">Log In</Link>
        </p>
      </form>
    </div>
  );
}

export default Signup;