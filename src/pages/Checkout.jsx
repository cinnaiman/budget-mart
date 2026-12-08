
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { apiRequest, getToken } from "../services/api";
import "./Checkout.css";

function Checkout() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [subtotal, setSubtotal] = useState(0);
  const DELIVERY_FEE = 100;
  const totalAmount = subtotal + DELIVERY_FEE;
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    street: "",
    city: ""
  });

  useEffect(() => {
    if (!getToken()) {
      navigate("/login");
      return;
    }

    const loadCart = async () => {
      try {
        const data = await apiRequest("/cart");
        setItems(data.items || []);
        setSubtotal(data.subtotal || 0);
      } catch (err) {
        setError(err.message || "Could not load your cart.");
      } finally {
        setLoading(false);
      }
    };

    loadCart();
  }, [navigate]);

  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!items.length) {
      setError("Your cart is empty. Add products before checkout.");
      return;
    }

    setSubmitting(true);

    try {
      const data = await apiRequest("/orders", {
        method: "POST",
        body: JSON.stringify({
          shippingAddress: {
            fullName: form.fullName.trim(),
            phone: form.phone.trim(),
            street: form.street.trim(),
            city: form.city.trim()
          }
        })
      });

      setOrder(data.order || data);
      setItems([]);
      setSubtotal(0);
    } catch (err) {
      setError(err.message || "Unable to place your order.");
    } finally {
      setSubmitting(false);
    }
  };

  const cartCount = items.reduce(
    (total, item) => total + (item.quantity || 0),
    0
  );

  if (loading) {
    return (
      <>
        <Header cartCount={0} />
        <main className="checkout-page">
          <p className="checkout-message">Loading checkout...</p>
        </main>
        <Footer />
      </>
    );
  }

  if (order) {
    return (
      <>
        <Header cartCount={0} />
        <main className="checkout-page">
          <section className="order-success">
            <div className="success-icon">✓</div>
            <span>ORDER CONFIRMED</span>
            <h1>Thank you for shopping with us!</h1>
            <p>Your order has been placed successfully.</p>
            {order._id && (
              <p className="order-reference">
                Order ID: <strong>{order._id}</strong>
              </p>
            )}
            <p>Payment method: Cash on Delivery</p>
            <Link to="/orders">View My Orders</Link>
            <Link className="success-secondary" to="/products">
              Continue Shopping
            </Link>
          </section>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header cartCount={cartCount} />

      <main className="checkout-page">
        <div className="checkout-container">
          <div className="checkout-heading">
            <span>ALMOST THERE</span>
            <h1>Checkout</h1>
            <p>Enter your delivery details to place your order.</p>
          </div>

          {error && <div className="checkout-error">{error}</div>}

          {items.length === 0 ? (
            <section className="checkout-empty">
              <h2>Your cart is empty</h2>
              <p>Add some products before proceeding to checkout.</p>
              <Link to="/products">Shop Products</Link>
            </section>
          ) : (
            <div className="checkout-layout">
              <form className="checkout-form" onSubmit={handleSubmit}>
                <h2>Delivery Information</h2>

                <label htmlFor="fullName">Full Name</label>
                <input
                  id="fullName"
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  required
                />

                <label htmlFor="phone">Phone Number</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="03XXXXXXXXX"
                  required
                />

                <label htmlFor="street">Street Address</label>
                <textarea
                  id="street"
                  name="street"
                  value={form.street}
                  onChange={handleChange}
                  placeholder="House number, street, area"
                  rows="3"
                  required
                />

                <label htmlFor="city">City</label>
                <input
                  id="city"
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  placeholder="Enter your city"
                  required
                />

                <div className="payment-method">
                  <strong>Payment Method</strong>
                  <span>Cash on Delivery (COD)</span>
                </div>

                <button type="submit" disabled={submitting}>
                  {submitting ? "Placing Order..." : "Place Order"}
                </button>
              </form>

              
<aside className="checkout-summary">
  <h2>Your Order</h2>

  {items.map((item) => (
    <div className="checkout-item" key={item.product?._id}>
      <span>
        {item.product?.name} × {item.quantity}
      </span>
      <strong>Rs. {item.itemTotal}</strong>
    </div>
  ))}

  <div className="checkout-total">
    <span>Subtotal</span>
    <strong>Rs. {subtotal}</strong>
  </div>

  <div className="checkout-total">
    <span>Delivery Fee</span>
    <strong>Rs. {DELIVERY_FEE}</strong>
  </div>

  <div className="checkout-grand-total">
    <span>Total Amount</span>
    <strong>Rs. {totalAmount}</strong>
  </div>

  <p>Payment method: Cash on Delivery</p>
</aside>

            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}

export default Checkout;
