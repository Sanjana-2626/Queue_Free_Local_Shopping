
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import "./Cart.css";

function Cart() {
  const {
    cartItems,
    updateQuantity,
    removeFromCart,
    cartTotal,
    clearCart,
  } = useCart();

  const navigate = useNavigate();

  const handleCheckout = () => {
    navigate("/customer/checkout");
  };

  return (
    <div className="cart-page">
      <div className="cart-container">
        <div className="cart-heading">
          <div>
            <h1>Your Cart</h1>
            <p>Review your selected products before checkout.</p>
          </div>
          <Link to="/customer/dashboard">Continue Shopping</Link>
        </div>

        {cartItems.length === 0 ? (
          <div className="empty-cart">
            <div className="empty-cart-icon">🛒</div>
            <h2>Your cart is empty</h2>
            <p>Add products from nearby shops to get started.</p>
            <Link
              to="/customer/dashboard"
              className="cart-primary-btn"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="cart-content">
            <section className="cart-items">
              <h2>Cart Items ({cartItems.length})</h2>

              {cartItems.map((item) => (
                <div className="cart-item" key={item.id}>
                  <img
                    src={item.image}
                    alt={item.name}
                    onError={(event) => {
                      event.currentTarget.src =
                        "https://placehold.co/100x100?text=Product";
                    }}
                  />

                  <div className="cart-item-details">
                    <h3>{item.name}</h3>
                    <p>{item.shop}</p>
                    <strong>₹{item.price}</strong>

                    <div className="quantity-controls">
                      <button
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1)
                        }
                        disabled={item.quantity <= 1}
                      >
                        −
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1)
                        }
                        disabled={item.quantity >= item.stock}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="cart-item-total">
                    <strong>₹{item.price * item.quantity}</strong>
                    <button onClick={() => removeFromCart(item.id)}>
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </section>

            <aside className="cart-summary">
              <h2>Order Summary</h2>

              <div className="summary-row">
                <span>Subtotal</span>
                <span>₹{cartTotal}</span>
              </div>

              <div className="summary-row">
                <span>Pickup</span>
                <span>At shop</span>
              </div>

              <div className="summary-row total-row">
                <strong>Total</strong>
                <strong>₹{cartTotal}</strong>
              </div>

              <button
                className="cart-primary-btn"
                onClick={handleCheckout}
              >
                Proceed to Checkout
              </button>

              <button className="clear-cart-btn" onClick={clearCart}>
                Clear Cart
              </button>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

export default Cart;
