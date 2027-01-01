import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Link, useNavigate } from "react-router-dom";
import "./Auth.css";
import { useAppData } from "../../context/AppDataContext";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginAccount } = useAppData();
  const [form, setForm] = useState({ email: "", password: "", role: "CUSTOMER" });
  const [error, setError] = useState("");
  const [message] = useState(location.state?.message || "");

  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.email.trim() || !form.password) {
      setError("Please enter your email and password.");
      return;
    }
    setBusy(true);
    const result = await loginAccount(form.email, form.password, form.role);
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    navigate(form.role === "SHOPKEEPER" ? "/shopkeeper/dashboard" : "/customer/dashboard");
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-icon">Q</span><h1>QueueFree</h1>
          <p>Shop smart. Skip the queue.</p>
        </div>
        <h2>Welcome Back!</h2>
        <p className="auth-subtitle">Login to continue shopping</p>
        <form onSubmit={handleSubmit}>
          <label>Email Address</label>
          <input type="email" placeholder="Enter your email" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <label>Password</label>
          <input type="password" placeholder="Enter your password" value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <label>Login As</label>
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="CUSTOMER">Customer</option><option value="SHOPKEEPER">Shopkeeper</option>
          </select>
          {message && <p role="status" style={{color:"#176b3a",marginTop:10}}>{message}</p>}
          {error && <p role="alert" style={{color:"#c62828",marginTop:10}}>{error}</p>}
          <button type="submit" className="auth-button" disabled={busy}>{busy ? "Logging in..." : "Login"}</button>
        </form>
        <p className="auth-footer">Don't have an account? <Link to="/register">Register</Link></p>
      </div>
    </div>
  );
}
export default Login;
