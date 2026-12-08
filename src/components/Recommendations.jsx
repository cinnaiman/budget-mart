import { useEffect, useState } from "react";
import { getRecommendations } from "../services/aiService";
import "./Recommendations.css";

function Recommendations({ onAddToCart }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadRecommendations() {
      try {
        const data = await getRecommendations();
        setProducts(data.recommendations || []);
      } catch (error) {
        console.error("Could not load recommendations:", error.message);
      } finally {
        setLoading(false);
      }
    }

    loadRecommendations();
  }, []);

  if (loading || !products.length) {
    return null;
  }

  return (
    <section className="recommendations-section">
      <div className="recommendations-heading">
        <span>POWERED BY AI</span>
        <h2>Recommended for You</h2>
        <p>Smart grocery suggestions from Budget Mart AI.</p>
      </div>

      <div className="recommendations-grid">
        {products.map((product) => (
          <article className="recommendation-card" key={product._id}>
            <img src={product.image} alt={product.name} />

            <h3>{product.name}</h3>
            <p>Rs. {product.price}</p>

            <button
              type="button"
              onClick={() => onAddToCart(product)}
              disabled={product.stock <= 0}
            >
              {product.stock > 0 ? "Add to Cart" : "Out of Stock"}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

export default Recommendations;