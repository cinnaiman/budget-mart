
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { apiRequest, getToken } from "../services/api";
import "./Cart.css";

function Cart() {
  const [items, setItems] = useState([]);
  const [subtotal, setSubtotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const navigate = useNavigate();

  const loadCart = async () => {
    try {
      const data = await apiRequest("/cart");
      const cartItems = data.items || [];

      setItems(cartItems);
      setSubtotal(data.subtotal || 0);
      setCartCount(
        cartItems.reduce((total, item) => total + item.quantity, 0)
      );
    } catch (err) {
      setError(err.message || "Unable to load your cart.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }

    loadCart();
  }, []);

  const updateQuantity = async (productId, quantity) => {
    try {
      await apiRequest("/cart/update", {
        method: "PUT",
        body: JSON.stringify({ productId, quantity })
      });

      await loadCart();
    } catch (err) {
      alert(err.message || "Could not update quantity.");
    }
  };

  const removeItem = async (productId) => {
    try {
      await apiRequest(`/cart/remove/${productId}`, {
        method: "DELETE"
      });

      await loadCart();
    } catch (err) {
      alert(err.message || "Could not remove product.");
    }
  };

  const clearCart = async () => {
    if (!window.confirm("Are you sure you want to clear your cart?")) return;

    try {
      await apiRequest("/cart/clear", { method: "DELETE" });
      await loadCart();
    } catch (err) {
      alert(err.message || "Could not clear cart.");
    }
  };

  if (!getToken()) {
    return (
      <>
        <Header cartCount={0} />
        <main className="cart-page">
          <div className="cart-empty">
            <h2>Please log in to view your cart</h2>
            <p>Your shopping cart is linked to your customer account.</p>
            <button onClick={() => navigate("/login")}>Log In</button>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header cartCount={cartCount} />

      <main className="cart-page">
        <div className="cart-container">
          <div className="cart-heading">
            <div>
              <span>YOUR SHOPPING BAG</span>
              <h1>Shopping Cart</h1>
            </div>
            <Link to="/products">Continue Shopping</Link>
          </div>

          {loading ? (
            <div className="cart-message">Loading your cart...</div>
          ) : error ? (
            <div className="cart-message cart-error">{error}</div>
          ) : items.length === 0 ? (
            <div className="cart-empty">
              <div className="cart-empty-icon">🛒</div>
              <h2>Your cart is empty</h2>
              <p>Looks like you haven't added anything to your cart yet.</p>
              <Link to="/products">Start Shopping</Link>
            </div>
          ) : (
            <div className="cart-layout">
              <section className="cart-items-panel">
                <div className="cart-items-heading">
                  <h2>Your Items ({cartCount})</h2>
                  <button onClick={clearCart}>Clear Cart</button>
                </div>

                {items.map((item) => {
                  const product = item.product;

                  if (!product) return null;

                  return (
                    <article className="cart-item" key={product._id}>
                      <div className="cart-item-image">
                        {product.image ? (
                          <img src={product.image} alt={product.name} />
                        ) : (
                          <span>Product</span>
                        )}
                      </div>

                      <div className="cart-item-info">
                        <h3>{product.name}</h3>
                        <p>Rs. {product.price} each</p>
                        <span>
                          {product.stock} available in stock
                        </span>

                        <div className="cart-quantity">
                          <button
                            disabled={item.quantity <= 1}
                            onClick={() =>
                              updateQuantity(product._id, item.quantity - 1)
                            }
                          >
                            −
                          </button>
                          <strong>{item.quantity}</strong>
                          <button
                            disabled={item.quantity >= product.stock}
                            onClick={() =>
                              updateQuantity(product._id, item.quantity + 1)
                            }
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="cart-item-total">
                        <strong>Rs. {item.itemTotal}</strong>
                        <button onClick={() => removeItem(product._id)}>
                          Remove
                        </button>
                      </div>
                    </article>
                  );
                })}
              </section>

              <aside className="cart-summary">
                <h2>Order Summary</h2>

                <div className="cart-summary-row">
                  <span>Subtotal</span>
                  <strong>Rs. {subtotal}</strong>
                </div>

                <div className="cart-summary-row">
                  <span>Delivery</span>
                  <span>Calculated at checkout</span>
                </div>

                <div className="cart-summary-total">
                  <span>Subtotal</span>
                  <strong>Rs. {subtotal}</strong>
                </div>

                <button
                  className="checkout-button"
                  onClick={() => navigate("/checkout")}
                >
                  Proceed to Checkout
                </button>

                <p>Secure checkout · Cash on Delivery</p>
              </aside>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}

export default Cart;
