import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useAppData } from "../../context/AppDataContext";
import "./CustomerDashboard.css";
import { errorMessage } from "../../services/api";

const categories = ["All","Grocery","Clothing","Electronics","Fruits and Vegetables","Home Needs","Stationery","General Store","Other"];

function CustomerDashboard() {
  const [selectedCategory,setSelectedCategory]=useState("All");
  const [searchTerm,setSearchTerm]=useState("");
  const {addToCart,updateQuantity,removeFromCart,cartItems,cartCount}=useCart();
  const {products,refreshProducts,logout}=useAppData();
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  useEffect(()=>{refreshProducts().catch(e=>setError(errorMessage(e))).finally(()=>setLoading(false));},[refreshProducts]);
  const navigate=useNavigate();

  const visibleProducts=useMemo(()=>products.filter(p=>p.isActive!==false && Number(p.availableStock ?? p.totalStock ?? p.stock)>0),[products]);
  const filteredProducts=visibleProducts.filter(p=>{
    const name=p.productName||p.name||"";
    const shopName=p.shopName||p.shop||"";
    return (selectedCategory==="All"||p.category===selectedCategory)
      && `${name} ${shopName} ${p.category||""}`.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const toCartProduct=(p)=>({
    ...p,
    name:p.productName||p.name,
    shop:p.shopName,
    shopAddress:p.shop?.address,
    stock:Number(p.availableStock ?? p.totalStock ?? p.stock ?? 0),
    image:p.imageUrl||p.image||"https://placehold.co/300x200?text=Product",
  });

  return <div className="customer-dashboard">
    <header className="customer-navbar">
      <Link to="/customer/dashboard" className="customer-brand"><span>Q</span> QueueFree</Link>
      <nav><Link to="/customer/dashboard">Home</Link><Link to="/customer/orders">My Reservations</Link><Link to="/customer/cart">Cart ({cartCount})</Link>
        <button onClick={()=>{logout();navigate("/login");}}>Logout</button></nav>
    </header>
    <main className="customer-main">
      <section className="customer-hero"><h1>Shop Smart. Skip the Queue.</h1><p>Discover local shops, compare prices and reserve your products before visiting.</p></section>
      <input className="product-search" type="text" placeholder="Search products or shops..." value={searchTerm} onChange={e=>setSearchTerm(e.target.value)}/>
      <section className="category-section"><h3>Browse Categories</h3><div className="category-list">
        {categories.map(category=><button key={category} className={selectedCategory===category?"active":""} onClick={()=>setSelectedCategory(category)}>{category}</button>)}
      </div></section>
      <section className="products-section"><div className="products-heading"><h3>Available Products</h3><span>{filteredProducts.length} products found</span></div>
        {error?<div className="no-products" role="alert">{error}</div>:loading?<div className="no-products">Loading products...</div>:!filteredProducts.length?<div className="no-products">No products are currently available. Please check again later.</div>:
          <div className="products-grid">{filteredProducts.map(product=><article className="product-card" key={product.id}>
            <img src={product.imageUrl||product.image||"https://placehold.co/300x200?text=Product"} alt={product.productName||product.name}/>
            <div className="product-card-content"><small>{product.category}</small><h4>{product.productName||product.name}</h4><p className="product-shop">{product.shopName||product.shop}</p>
              <div className="product-price-row"><strong>₹{product.price}</strong><span>{product.availableStock??product.totalStock??product.stock} available</span></div>
              {(() => {
                const inCart = cartItems.find((item) => item.id === product.id);
                return inCart ? <div className="qf-quantity-control" aria-label={`Quantity for ${product.productName || product.name}`}>
                  <button type="button" aria-label="Decrease quantity" onClick={() => inCart.quantity <= 1 ? removeFromCart(product.id) : updateQuantity(product.id, inCart.quantity - 1)}>−</button>
                  <strong>{inCart.quantity}</strong>
                  <button type="button" aria-label="Increase quantity" disabled={inCart.quantity >= Number(product.availableStock ?? product.totalStock ?? product.stock ?? 0)} onClick={() => updateQuantity(product.id, inCart.quantity + 1)}>+</button>
                </div> : <button className="add-cart-btn" onClick={()=>addToCart(toCartProduct(product))}>Add to Cart</button>;
              })()}
            </div></article>)}</div>}
      </section>
    </main>
  </div>;
}
export default CustomerDashboard;
