
import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import "./Categories.css";

function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await apiRequest("/categories");
        setCategories(Array.isArray(data) ? data : data.categories || []);
      } catch (error) {
        console.error("Failed to load categories:", error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  return (
    <section className="categories-section">
      <div className="section-heading">
        <div>
          <span className="section-label">EXPLORE OUR STORE</span>
          <h2>Shop by Category</h2>
          <p>Find everything you need for your everyday shopping.</p>
        </div>

        <a href="/categories" className="view-all-link">
          View All →
        </a>
      </div>

      {loading ? (
        <p>Loading categories...</p>
      ) : (
        <div className="categories-grid">
          {categories.map((category) => (
            <a
              href={`/products?category=${category._id}`}
              className="category-card"
              key={category._id}
            >
              <div className="category-image">
                {category.image ? (
                  <img src={category.image} alt={category.name} />
                ) : (
                  <div className="category-image-placeholder">
                    {category.name}
                  </div>
                )}
              </div>

              <div className="category-info">
                <h3>{category.name}</h3>
                <span>Explore →</span>
              </div>
            </a>
          ))}

          {categories.length === 0 && (
            <p>No categories available right now.</p>
          )}
        </div>
      )}
    </section>
  );
}

export default Categories;
