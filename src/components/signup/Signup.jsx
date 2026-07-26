import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import "./Signup.css"

function Signup() {

  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    mblNo: "",
    pass: "",
    confirmPass:""
  });

  const [error,setError] = useState("");
  const [success,setSuccess] = useState(false);

  const handleChange = (e) => {
    const updatedForm = {
      ...form,
      [e.target.name]: e.target.value
    };
    setForm(updatedForm);

    if(updatedForm.name === "" || updatedForm.mblNo === "" || updatedForm.pass === "" || updatedForm.confirmPass === ""){
      setError("Please fill all the fields")
      return;
    }
    if (updatedForm.pass !== updatedForm.confirmPass) {
      setError("pass and confirm pass should be same");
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

    if (
      form.name === "" ||
      form.mblNo === "" ||
      form.pass === "" ||
      form.confirmPass === ""
    ) {
      setError("Please fill all the fields");
      return;
    }

    if (form.pass !== form.confirmPass) {
      setError("Password and confirm password should be same");
      return;
    }
    try {
      const res = await axios.post(`${import.meta.env.VITE_BE_HTTP_URL}/auth/signup`,form);
      if(res.status === 200 || res.status === 201){
        setSuccess(true);
         setTimeout(() => {
          navigate("/");
         }, 1200);
      }
    } catch (error) {
      const errorMsg = typeof error.response?.data === "string" 
        ? error.response.data 
        : (error.response?.data?.message || error.message);
      setError(errorMsg);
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
        <h2>Create Account</h2>
        <input
          name="name"
          placeholder="Name"
          value={form.name}
          onChange={handleChange}
        />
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
        <input
          type="password"
          name="confirmPass"
          placeholder="Confirm Password"
          value={form.confirmPass}
          onChange={handleChange}
        />
        <span className="error_alert">{error}</span>
        <button type="submit">
          Signup
        </button>
        <p className="redirect-link">
          Already have an account? <Link to="/">Log In</Link>
        </p>
      </form>
    </div>
  );
}

export default Signup;