
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { apiRequest, getToken } from "../services/api";
import "./Products.css";

function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const selectedCategory = searchParams.get("category") || "";
  const currentSearch = searchParams.get("search") || "";

  useEffect(() => {
    setSearch(currentSearch);
  }, [currentSearch]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await apiRequest("/categories");
        setCategories(Array.isArray(data) ? data : data.categories || []);
      } catch (err) {
        console.error("Failed to load categories:", err.message);
      }
    };

    fetchCategories();
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams();

        if (selectedCategory) params.set("category", selectedCategory);
        if (currentSearch) params.set("search", currentSearch);

        const query = params.toString();
        const data = await apiRequest(
          `/products${query ? `?${query}` : ""}`
        );

        setProducts(data.products || []);
      } catch (err) {
        setError(err.message || "Unable to load products.");
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [selectedCategory, currentSearch]);

  useEffect(() => {
    const fetchCartCount = async () => {
      if (!getToken()) return;

      try {
        const data = await apiRequest("/cart");
        const items = data.items || data.cart?.items || [];

        setCartCount(
          items.reduce((total, item) => total + (item.quantity || 0), 0)
        );
      } catch (err) {
        console.error("Could not load cart:", err.message);
      }
    };

    fetchCartCount();
  }, []);

  const handleSearch = (event) => {
    event.preventDefault();

    const nextParams = new URLSearchParams(searchParams);

    if (search.trim()) {
      nextParams.set("search", search.trim());
    } else {
      nextParams.delete("search");
    }

    setSearchParams(nextParams);
  };

  const handleCategoryChange = (event) => {
    const nextParams = new URLSearchParams(searchParams);
    const categoryId = event.target.value;

    if (categoryId) {
      nextParams.set("category", categoryId);
    } else {
      nextParams.delete("category");
    }

    setSearchParams(nextParams);
  };

  const clearFilters = () => {
    setSearch("");
    setSearchParams({});
  };

  const handleAddToCart = async (product) => {
    if (!getToken()) {
      alert("Please log in before adding products to your cart.");
      navigate("/login");
      return;
    }

    try {
      await apiRequest("/cart/add", {
        method: "POST",
        body: JSON.stringify({
          productId: product._id,
          quantity: 1
        })
      });

      setCartCount((count) => count + 1);
      alert(`${product.name} added to your cart!`);
    } catch (err) {
      alert(err.message || "Could not add this product to your cart.");
    }
  };

  return (
    <>
      <Header cartCount={cartCount} />

      <main className="products-page">
        <section className="products-banner">
          <span>FRESH FINDS, GREAT PRICES</span>
          <h1>Our Products</h1>
          <p>Explore quality groceries and everyday essentials at great prices.</p>
        </section>

        <section className="products-content">
          <div className="products-heading">
            <div>
              <span className="products-label">BUDGET MART STORE</span>
              <h2>Shop All Products</h2>
              <p>Find your everyday favourites in one place.</p>
            </div>
            <span className="products-count">
              {products.length} products
            </span>
          </div>

          <div className="products-toolbar">
            <form className="products-search" onSubmit={handleSearch}>
              <input
                type="search"
                placeholder="Search products..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <button type="submit">Search</button>
            </form>

            <select
              value={selectedCategory}
              onChange={handleCategoryChange}
              aria-label="Filter by category"
            >
              <option value="">All Categories</option>
              {categories.map((category) => (
                <option key={category._id} value={category._id}>
                  {category.name}
                </option>
              ))}
            </select>

            <button className="clear-filters" onClick={clearFilters}>
              Clear Filters
            </button>
          </div>

          {loading ? (
            <div className="products-message">Loading products...</div>
          ) : error ? (
            <div className="products-message products-error">{error}</div>
          ) : products.length === 0 ? (
            <div className="products-message">
              No products found. Try another search or category.
            </div>
          ) : (
            <div className="products-grid">
              {products.map((product) => {
                const hasDiscount =
                  product.oldPrice && product.oldPrice > product.price;

                const discount = hasDiscount
                  ? Math.round(
                      ((product.oldPrice - product.price) /
                        product.oldPrice) *
                        100
                    )
                  : 0;

                return (
                  <article className="store-product-card" key={product._id}>
                    <div className="store-product-image">
                      {product.image ? (
                        <img src={product.image} alt={product.name} />
                      ) : (
                        <div className="product-placeholder">
                          {product.name}
                        </div>
                      )}

                      {discount > 0 && (
                        <span className="store-discount">
                          {discount}% OFF
                        </span>
                      )}
                    </div>

                    <div className="store-product-details">
                      <span className="store-product-category">
                        {product.category?.name || "General"}
                      </span>

                      <h3>{product.name}</h3>

                      <p className="store-product-description">
                        {product.description || "Quality everyday grocery essential."}
                      </p>

                      <div className="store-product-price">
                        <strong>Rs. {product.price}</strong>
                        {hasDiscount && (
                          <del>Rs. {product.oldPrice}</del>
                        )}
                      </div>

                      <button
                        className="store-add-button"
                        onClick={() => handleAddToCart(product)}
                        disabled={product.stock <= 0}
                      >
                        {product.stock <= 0 ? "Out of Stock" : "+ Add to Cart"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </>
  );
}

export default Products;
