import { Link } from "react-router-dom";
import "./Header.css";

function Header({ cartCount = 0 }) {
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

        <form className="search-bar" onSubmit={(e) => e.preventDefault()}>
          <input
            type="text"
            placeholder="Search for products, brands and more..."
            aria-label="Search products"
          />
          <button type="submit">Search</button>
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
          <Link to="/products?category=fruits">Fruits & Vegetables</Link>
          <Link to="/products?category=dairy">Dairy & Eggs</Link>
          <Link to="/products?category=bakery">Bakery</Link>
          <Link to="/products?category=beverages">Beverages</Link>
          <Link to="/products?offers=true" className="offers-link">Special Offers</Link>

          {/* AI Features */}
          <Link to="/meal-planner">AI Meal Planner</Link>
          <Link to="/budget-optimizer">AI Budget Optimizer</Link>
        </div>
      </nav>
    </header>
  );
}

export default Header;
