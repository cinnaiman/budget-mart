
import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import "./PopularProducts.css";

function PopularProducts({ onAddToCart }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const data = await apiRequest("/products?featured=true");
        setProducts(data.products || []);
      } catch (error) {
        console.error("Failed to load popular products:", error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  if (loading) {
    return (
      <section className="popular-section">
        <p>Loading popular products...</p>
      </section>
    );
  }

  return (
    <section className="popular-section">
      <div className="section-heading">
        <div>
          <span className="section-label">CUSTOMER FAVOURITES</span>
          <h2>Popular Products</h2>
          <p>Everyday essentials loved by our customers.</p>
        </div>

        <a href="/products" className="view-all-link">
          Shop All →
        </a>
      </div>

      <div className="popular-grid">
        {products.map((product) => (
          <div className="popular-card" key={product._id}>
            <div className="popular-image">
              <img src={product.image} alt={product.name} />
            </div>

            <div className="popular-details">
              <span>{product.category?.name || "General"}</span>

              <h3>{product.name}</h3>

              <strong>Rs. {product.price}</strong>

              <button onClick={() => onAddToCart(product)}>
                + Add to Cart
              </button>
            </div>
          </div>
        ))}

        {products.length === 0 && (
          <p>No featured products available right now.</p>
        )}
      </div>
    </section>
  );
}

export default PopularProducts;
