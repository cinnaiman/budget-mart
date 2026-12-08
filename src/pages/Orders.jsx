
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { apiRequest, getToken } from "../services/api";
import "./Orders.css";

function Orders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getToken()) {
      navigate("/login");
      return;
    }

    const loadOrders = async () => {
      try {
        const data = await apiRequest("/orders/my-orders");
        setOrders(data.orders || []);
      } catch (err) {
        setError(err.message || "Could not load your orders.");
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, [navigate]);

  return (
    <>
      <Header cartCount={0} />

      <main className="orders-page">
        <div className="orders-container">
          <div className="orders-heading">
            <span>YOUR ACCOUNT</span>
            <h1>My Orders</h1>
            <p>Keep track of your Budget Mart purchases.</p>
          </div>

          {loading ? (
            <div className="orders-message">Loading your orders...</div>
          ) : error ? (
            <div className="orders-message orders-error">{error}</div>
          ) : orders.length === 0 ? (
            <div className="orders-empty">
              <h2>No orders yet</h2>
              <p>Your placed orders will appear here.</p>
              <Link to="/products">Start Shopping</Link>
            </div>
          ) : (
            <div className="orders-list">
              {orders.map((order) => (
                <article className="order-card" key={order._id}>
                  <div className="order-card-heading">
                    <div>
                      <span>ORDER ID</span>
                      <strong>{order._id}</strong>
                    </div>
                    <span className={`order-status ${String(order.orderStatus || "pending").toLowerCase()}`}>
                      {order.orderStatus || "Pending"}
                    </span>
                  </div>

                  <div className="order-card-details">
                    <div>
                      <span>Order Date</span>
                      <strong>
                        {order.createdAt
                          ? new Date(order.createdAt).toLocaleDateString()
                          : "—"}
                      </strong>
                    </div>

                    <div>
                      <span>Items</span>
                      <strong>{order.items?.reduce((sum, item) => sum + (item.quantity || 0), 0) || 0}</strong>
                    </div>

                    <div>
                      <span>Total Amount</span>
                      <strong>Rs. {order.totalAmount}</strong>
                    </div>

                    <div>
                      <span>Payment</span>
                      <strong>{order.paymentMethod || "Cash on Delivery"}</strong>
                    </div>
                  </div>

                  <div className="order-products">
                    {order.items?.map((item, index) => (
                      <div className="order-product-row" key={item._id || index}>
                        <span>{item.name} × {item.quantity}</span>
                        <strong>Rs. {item.price * item.quantity}</strong>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}

export default Orders;
