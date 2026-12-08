
import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import "./WeeklyDeals.css";

function WeeklyDeals({ onAddToCart }) {
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDeals = async () => {
      try {
        const data = await apiRequest("/products?sale=true");
        setDeals(data.products || []);
      } catch (error) {
        console.error("Failed to load weekly deals:", error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDeals();
  }, []);

  if (loading) {
    return (
      <section className="deals-section">
        <p>Loading weekly deals...</p>
      </section>
    );
  }

  return (
    <section className="deals-section">
      <div className="section-heading">
        <div>
          <span className="section-label">DON'T MISS OUT</span>
          <h2>Weekly Deals</h2>
          <p>Great savings on your everyday essentials.</p>
        </div>

        <a href="/offers" className="view-all-link">
          View All →
        </a>
      </div>

      <div className="deals-grid">
        {deals.map((product) => {
          const discount =
            product.oldPrice && product.oldPrice > product.price
              ? Math.round(
                  ((product.oldPrice - product.price) / product.oldPrice) * 100
                )
              : 0;

          return (
            <div className="deal-card" key={product._id}>
              <div className="deal-image">
                <img src={product.image} alt={product.name} />

                {discount > 0 && (
                  <span className="discount-badge">
                    {discount}% OFF
                  </span>
                )}
              </div>

              <div className="deal-details">
                <span className="product-category">
                  {product.category?.name || "General"}
                </span>

                <h3>{product.name}</h3>

                <div className="product-prices">
                  <strong>Rs. {product.price}</strong>

                  {product.oldPrice > product.price && (
                    <del>Rs. {product.oldPrice}</del>
                  )}
                </div>

                <button
                  className="add-cart-button"
                  onClick={() => onAddToCart(product)}
                >
                  + Add to Cart
                </button>
              </div>
            </div>
          );
        })}

        {deals.length === 0 && (
          <p>No weekly deals available right now.</p>
        )}
      </div>
    </section>
  );
}

export default WeeklyDeals;
