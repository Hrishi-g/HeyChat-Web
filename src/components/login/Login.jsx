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

  // OTP Verification flow states
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(300); // 5 minutes in seconds
  const [successMsg, setSuccessMsg] = useState("");

  // Check localStorage for active timer on mobile number changes
  useEffect(() => {
    if (form.mblNo) {
      const savedExpiry = localStorage.getItem(`otp_expiry_${form.mblNo}`);
      if (savedExpiry) {
        const expiryTime = parseInt(savedExpiry, 10);
        const remaining = Math.floor((expiryTime - Date.now()) / 1000);
        if (remaining > 0) {
          setOtpSent(true);
          setTimer(remaining);
          setSuccessMsg("An active OTP is already sent to this number.");
          setError("");
        } else {
          localStorage.removeItem(`otp_expiry_${form.mblNo}`);
          setOtpSent(false);
          setSuccessMsg("");
        }
      } else {
        setOtpSent(false);
        setSuccessMsg("");
      }
    } else {
      setOtpSent(false);
      setSuccessMsg("");
    }
  }, [form.mblNo]);

  // Countdown timer effect
  useEffect(() => {
    let interval = null;
    if (otpSent && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => {
          const nextVal = prev - 1;
          if (nextVal <= 0) {
            localStorage.removeItem(`otp_expiry_${form.mblNo}`);
          }
          return nextVal;
        });
      }, 1000);
    } else if (timer === 0) {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [otpSent, timer, form.mblNo]);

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
      localStorage.setItem(`otp_expiry_${form.mblNo}`, expiryTime.toString());

      setOtpSent(true);
      setTimer(seconds);
      setLoading(false);
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || err.message || "Failed to send OTP");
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
        localStorage.removeItem(`otp_expiry_${form.mblNo}`);
        setSuccess(true);
        setTimeout(() => {
          navigate("/home");
        }, 1200);
      } else {
        setLoading(false);
      }
    } catch (err) {
      setLoading(false);
      setError(err.response?.data?.message || err.message || "OTP verification failed");
    }
  };

  // Circular timer details
  const radius = 35;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (timer / 300) * circumference;

  const formatTime = (timeInSeconds) => {
    const mins = Math.floor(timeInSeconds / 60);
    const secs = timeInSeconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="signup-container">
      <div className="signup-card">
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
        <h2>Login to your Account</h2>
        
        {successMsg && !otpSent && <div className="success-message">{successMsg}</div>}

        <form onSubmit={otpSent ? handleVerifyOtp : handleSendOtp} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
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
              
              <div className="timer-wrapper">
                <div className="circular-timer">
                  <svg>
                    <circle
                      cx="45"
                      cy="45"
                      r={radius}
                      stroke="#E4E8EE"
                      strokeWidth="5"
                      fill="transparent"
                    />
                    <circle
                      cx="45"
                      cy="45"
                      r={radius}
                      stroke="##FF4D4F"
                      strokeWidth="5"
                      fill="transparent"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="timer-text">{formatTime(timer)}</span>
                </div>
              </div>
            </div>
          )}

          <span className="error_alert">{error}</span>

          {otpSent ? (
            <div className="otp-actions">
              <button
                type="button"
                className="resend-btn"
                onClick={handleSendOtp}
                disabled={timer > 0 || loading}
              >
                Resend
              </button>
              <button type="submit" disabled={loading}>
                {loading ? "Verifying..." : "Confirm"}
              </button>
            </div>
          ) : (
            <button type="submit" disabled={loading}>
              {loading ? "Sending OTP..." : "Login"}
            </button>
          )}

          <p className="redirect-link">
            Don't have an account? <Link to="/signup">Sign Up</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export default Login;