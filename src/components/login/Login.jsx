import { useState } from "react";
import { Link,useNavigate } from "react-router-dom";
import api, { setCsrfToken } from "../../api/api";
import "../signup/Signup.css"

function Login() {

  const [form, setForm] = useState({
    mblNo: "",
    pass: ""
  });

  const navigate = useNavigate();
  const [error,setError] = useState("");
  const [success,setSuccess] = useState(false);

  const handleChange = (e) => {
    const updatedForm = {
      ...form,
      [e.target.name]: e.target.value
    };
    setForm(updatedForm);

    if(updatedForm.mblNo === "" || updatedForm.pass === ""){
      setError("Please fill all the fields")
      return;
    }
    if(updatedForm.pass.length<8){
      setError("pass must be at least 8 characters long");
      return;
    }
    setError("");
  };


  const handleSubmit = async(e) => {
    e.preventDefault();
    try {
      const res = await api.post("/auth/login",
        form,
        {
          headers: {
            "X-Client-Type": "web"
          }
        });
      if (res.status === 200 || res.status === 201) {
        const csrfRes = await api.get("/auth/csrf");
        setCsrfToken(csrfRes.data.token);
        console.log("CSRF Token:", csrfRes.data.token);
        setSuccess(true);
        setTimeout(() => {
             navigate("/home");
        }, 2000);
      }
    }catch (error) {
      setError(error.response?.data?.message || error.message);
    }
  };

   if(success) {
    return (
      <div className="signup-container">
        <div className="success-card">
          <h2>✅ Login Successful</h2>
          <p>
            Redirecting to Home...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="signup-container">
      <form onSubmit={handleSubmit} className="signup-card">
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
        <button type="submit">
          Login
        </button>
        <p className="redirect-link">
          Don't have an account? <Link to="/signup">Sign Up</Link>
        </p>
      </form>
    </div>
  );
}

export default Login;