import { useState, useEffect } from "react";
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

  const hashIdentifier = (val) => {
    let h = 2166136261;
    for (let i = 0; i < val.length; i++) {
      h ^= val.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  };

  // OTP Verification flow states (hashed key check, no personal info stored)
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(300);
  const [successMsg, setSuccessMsg] = useState("");

  // Countdown timer effect
  useEffect(() => {
    let interval = null;
    if (otpSent && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => {
          const nextVal = prev - 1;
          if (nextVal <= 0) {
            localStorage.removeItem("otp_expiry");
          }
          return Math.max(nextVal, 0);
        });
      }, 1000);
    } else if (timer === 0) {
      localStorage.removeItem("otp_expiry");
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [otpSent, timer]);

  const handleChange = (e) => {
    const updatedForm = {
      ...form,
      [e.target.name]: e.target.value
    };
    setForm(updatedForm);

    if (e.target.name === "mblNo") {
      try {
        const raw = localStorage.getItem("otp_expiry");
        if (raw) {
          const parsed = JSON.parse(raw);
          const rem = Math.floor((parsed.exp - Date.now()) / 1000);
          if (rem <= 0) {
            localStorage.removeItem("otp_expiry");
          } else if (parsed.h === hashIdentifier(e.target.value)) {
            setOtpSent(true);
            setTimer(rem);
            setSuccessMsg("An active OTP is already sent to this number.");
            setError("");
            return;
          }
        }
      } catch {
        localStorage.removeItem("otp_expiry");
      }
      setOtpSent(false);
      setSuccessMsg("");
    }

    if (!updatedForm.mblNo || !updatedForm.pass) {
      setError("Please fill all the fields");
      return;
    }
    if (updatedForm.pass.length < 8) {
      setError("Password must be at least 8 characters long");
      return;
    }
    setError("");
  };

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();

    if (!form.mblNo || !form.pass) {
      setError("Please fill all the fields");
      return;
    }

    setLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      const res = await api.post("/auth/login", form, {
        headers: {
          "X-Client-Type": "web"
        }
      });

      let seconds = 300;
      let msg = "OTP sent successfully";
      if (typeof res.data === "string") {
        if (res.data.startsWith("OTP_ACTIVE:")) {
          const parts = res.data.split(":");
          seconds = parseInt(parts[1], 10) || 300;
          msg = "An active OTP is already sent to this number.";
        } else if (res.data.includes("Email: ")) {
          const email = res.data.split("Email: ")[1];
          msg = `OTP sent successfully on registered email: ${email}`;
        } else {
          msg = res.data;
        }
      }

      setSuccessMsg(msg);

      const expiryTime = Date.now() + seconds * 1000;
      localStorage.setItem("otp_expiry", JSON.stringify({
        h: hashIdentifier(form.mblNo),
        exp: expiryTime
      }));

      setOtpSent(true);
      setTimer(seconds);
      setLoading(false);
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.errorMsg || err.response?.data?.message || (typeof err.response?.data === "string" ? err.response.data : "") || err.message || "Failed to send OTP");
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();

    if (!otp) {
      setError("Please enter the OTP");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await api.post("/auth/verify-otp", {
        mblNo: form.mblNo,
        otp: otp
      }, {
        headers: {
          "X-Client-Type": "web"
        }
      });

      if (res.status === 200 || res.status === 201) {
        localStorage.removeItem("otp_expiry");
        setSuccess(true);
        setTimeout(() => {
          navigate("/home");
        }, 1200);
      } else {
        setLoading(false);
      }
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.errorMsg || err.response?.data?.message || (typeof err.response?.data === "string" ? err.response.data : "") || err.message || "OTP verification failed");
    }
  };

  const formatTime = (timeInSeconds) => {
    const mins = Math.floor(timeInSeconds / 60);
    const secs = timeInSeconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="signup-container">
      <form onSubmit={otpSent ? handleVerifyOtp : handleSendOtp} className="signup-card" autoComplete="off">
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

        <div className="app-screen-header">
          {otpSent && (
            <button type="button" className="back-nav-btn" onClick={() => setOtpSent(false)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
            </button>
          )}
          <h2>{otpSent ? "Verify OTP" : "Welcome Back"}</h2>
          {/* <div className="header-right-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/></svg>
          </div> */}
        </div>

        <p style={{ textAlign: "center", color: "#4B5563", fontSize: "14px", margin: "-4px 0 0 0", lineHeight: "1.4" }}>
          {otpSent ? "Enter the verification code sent to your registered email." : "Enter your mobile number and password to log in."}
        </p>

        {/* Success / OTP Sent Message Badge */}
        {successMsg && (
          <div className="success-message-badge">
            <span className="green-status-dot">●</span>
            <span>{successMsg}</span>
          </div>
        )}

        {!otpSent ? (
          <>
            {/* Mobile Number */}
            <div className="input-field-group">
              <label className="field-label">Mobile Number</label>
              <div className="app-input-field">
                <span className="input-left-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                </span>
                <input
                  name="mblNo"
                  type="number"
                  placeholder="Mobile Number"
                  value={form.mblNo}
                  onChange={handleChange}
                />
              </div>
            </div>

            {/* Password */}
            <div className="input-field-group">
              <label className="field-label">Password</label>
              <div className="app-input-field">
                <span className="input-left-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </span>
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
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6B7280" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  )}
                </button>
              </div>
            </div>
          </>
        ) : (
          /* OTP Input & Timer Section (Matching Image 2) */
          <div className="otp-verification-section">
            <div className="input-field-group">
              <label className="field-label">Enter OTP</label>
              <div className="app-input-field">
                <span className="input-left-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </span>
                <input
                  type="text"
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  maxLength={6}
                />
              </div>
            </div>

            {/* Sleek Timer Card (Matching Image 2) */}
            <div className="otp-timer-card">
              <div className="otp-timer-header">
                <span className="green-status-dot">●</span>
                <span className="clock-icon">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                </span>
                <span className="timer-label-text">Resend OTP Available In:</span>
                <span className="timer-black-badge">{formatTime(timer)}</span>
              </div>
              <div className="timer-progress-bar-bg">
                <div className="timer-progress-bar-fill" style={{ width: `${(timer / 300) * 100}%` }}></div>
              </div>
            </div>
          </div>
        )}

        {error && <span className="error_alert">{error}</span>}

        {!otpSent ? (
          <button type="submit" className="app-primary-btn" disabled={loading}>
            {loading ? "SENDING OTP..." : "NEXT"}
          </button>
        ) : (
          /* Action Buttons Row (Matching Image 2) */
          <div className="otp-two-buttons-row">
            <button
              type="button"
              className="app-secondary-btn"
              onClick={() => {
                if (!form.mblNo || !form.pass) {
                  setOtpSent(false);
                  setError("Please enter your mobile number and password to resend OTP.");
                  return;
                }
                handleSendOtp();
              }}
              disabled={timer > 0 || loading}
            >
              Resend OTP
            </button>
            <button type="submit" className="app-primary-btn" disabled={loading}>
              {loading ? "VERIFYING..." : "Confirm OTP"}
            </button>
          </div>
        )}

        <p className="redirect-link">
          Don't have an account? <Link to="/signup">Sign Up</Link>
        </p>

        <p className="auth-footer-terms">
          By logging in, you agree to our Terms of Service & Privacy Policy.
        </p>
      </form>
    </div>
  );
}

export default Login;