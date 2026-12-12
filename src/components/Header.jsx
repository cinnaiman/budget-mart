import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "./Header.css";

function Header({ cartCount = 0 }) {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setSearch(new URLSearchParams(location.search).get("search") || "");
  }, [location.search]);

  const handleSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams(location.search);
    const value = search.trim();

    if (value) params.set("search", value);
    else params.delete("search");

    const query = params.toString();
    navigate(`/products${query ? `?${query}` : ""}`);
  };

  return (
    <header className="site-header">
      <div className="announcement-bar">
        <p>Fresh groceries, great prices! Shop smarter with Budget Mart.</p>
      </div>

      <div className="main-header">
        <Link to="/" className="brand-logo">
          Budget<span>Mart</span>
          <small>FRESHNESS EVERY DAY</small>
        </Link>

        <form className="search-bar" onSubmit={handleSearch} role="search">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products, brands and categories..."
            aria-label="Search products, brands and categories"
          />
          {search && (
            <button
              className="search-clear"
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
          <button className="search-submit" type="submit">Search</button>
        </form>

        <div className="header-actions">
          <Link to="/login" className="header-action">
            <span>♙</span>
            <small>Account</small>
          </Link>

          <Link to="/orders" className="header-action">
            <span>♡</span>
            <small>Orders</small>
          </Link>

          <Link to="/cart" className="header-action cart-action">
            <span>🛒</span>
            <small>Cart ({cartCount})</small>
          </Link>
        </div>
      </div>

      <nav className="main-navigation">
        <div className="navigation-links">
          <Link to="/">Home</Link>
          <Link to="/products">Shop All</Link>
          <Link to="/products?category=fruits">Fruits &amp; Vegetables</Link>
          <Link to="/products?category=dairy">Dairy &amp; Eggs</Link>
          <Link to="/products?category=bakery">Bakery</Link>
          <Link to="/products?category=beverages">Beverages</Link>
          <Link to="/products?offers=true" className="offers-link">Special Offers</Link>
          <Link to="/meal-planner">AI Meal Planner</Link>
          <Link to="/budget-optimizer">AI Budget Optimizer</Link>
        </div>
      </nav>
    </header>
  );
}

export default Header;
