import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Auth.css";
import { useAppData } from "../../context/AppDataContext";

function Register() {
  const navigate = useNavigate();
  const { registerAccount } = useAppData();
  const [role, setRole] = useState("CUSTOMER");
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name:"", email:"", phone:"", password:"", shopName:"", address:"",
    category:"Grocery", openingTime:"09:00", closingTime:"21:00",
  });
  const updateField = (e) => setForm((prev) => ({...prev, [e.target.name]:e.target.value}));

  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name.trim() || !form.email.trim() || !form.phone || !form.password) {
      setError("Please fill all required fields."); return;
    }
    if (!/^[0-9]{10}$/.test(form.phone)) {
      setError("Enter a valid 10-digit phone number."); return;
    }
    if (form.password.length < 6) {
      setError("Password must contain at least 6 characters."); return;
    }
    if (role === "SHOPKEEPER" && (!form.shopName.trim() || !form.address.trim())) {
      setError("Please enter your shop name and shop address."); return;
    }
    setBusy(true);
    const result = await registerAccount({...form, role});
    setBusy(false);
    if (!result.ok) { setError(result.message); return; }
    navigate("/login", { state: { message: result.warning || "Registration successful. Please log in with your new account." } });
  };

  return (
    <div className="auth-page"><div className="auth-card register-card">
      <div className="auth-brand"><span className="brand-icon">Q</span><h1>QueueFree</h1><p>Join your local shopping community</p></div>
      <h2>Create Account</h2><p className="auth-subtitle">Register to get started</p>
      <div className="role-switch">
        <button type="button" className={role==="CUSTOMER"?"active":""} onClick={()=>setRole("CUSTOMER")}>Customer</button>
        <button type="button" className={role==="SHOPKEEPER"?"active":""} onClick={()=>setRole("SHOPKEEPER")}>Shopkeeper</button>
      </div>
      <form onSubmit={handleSubmit}>
        <label>{role==="SHOPKEEPER"?"Owner Name":"Full Name"}</label>
        <input name="name" value={form.name} onChange={updateField} placeholder="Enter your name" />
        <label>Email Address</label><input name="email" type="email" value={form.email} onChange={updateField} placeholder="Enter email" />
        <label>Contact Number</label><input name="phone" maxLength="10" value={form.phone} onChange={updateField} placeholder="10-digit mobile number" />
        <label>Password</label><input name="password" type="password" value={form.password} onChange={updateField} placeholder="Create password (min. 6 characters)" />
        {role==="SHOPKEEPER" && <>
          <div className="form-divider">Shop Details</div>
          <label>Shop Name</label><input name="shopName" value={form.shopName} onChange={updateField} placeholder="Enter shop name" />
          <label>Shop Address</label><textarea name="address" value={form.address} onChange={updateField} placeholder="Enter complete shop address" />
          <label>Shop Category</label><select name="category" value={form.category} onChange={updateField}>
            {["Grocery","Electronics","Stationery","Clothing","Fruits and Vegetables","General Store","Other"].map(x=><option key={x}>{x}</option>)}
          </select>
          <div className="time-fields"><div><label>Opening Time</label><input name="openingTime" type="time" value={form.openingTime} onChange={updateField}/></div>
          <div><label>Closing Time</label><input name="closingTime" type="time" value={form.closingTime} onChange={updateField}/></div></div>
        </>}
        {error && <p role="alert" style={{color:"#c62828",marginTop:10}}>{error}</p>}
        <button type="submit" className="auth-button" disabled={busy}>{busy ? "Creating..." : "Create Account"}</button>
      </form>
      <p className="auth-footer">Already have an account? <Link to="/login">Login</Link></p>
    </div></div>
  );
}
export default Register;
