import "./Header.css";

function Header({ cartCount = 0 }) {
  return (
    <header className="site-header">
      <div className="announcement-bar">
        <p>Fresh groceries, great prices! Shop smarter with Budget Mart.</p>
      </div>

      <div className="main-header">
        <a href="/" className="brand-logo">
          Budget<span>Mart</span>
          <small>FRESHNESS EVERY DAY</small>
        </a>

        <form className="search-bar" onSubmit={(e) => e.preventDefault()}>
          <input
            type="text"
            placeholder="Search for products, brands and more..."
            aria-label="Search products"
          />
          <button type="submit">Search</button>
        </form>

        <div className="header-actions">
          <a href="/login" className="header-action">
            <span>♙</span>
            <small>Account</small>
          </a>

          <a href="/wishlist" className="header-action">
            <span>♡</span>
            <small>Wishlist</small>
          </a>

          <a href="/cart" className="header-action cart-action">
            <span>🛒</span>
            <small>Cart ({cartCount})</small>
          </a>
        </div>
      </div>

      <nav className="main-navigation">
        <div className="navigation-links">
          <a href="/">Home</a>
          <a href="/products">Shop All</a>
          <a href="/categories/fruits">Fruits & Vegetables</a>
          <a href="/categories/dairy">Dairy & Eggs</a>
          <a href="/categories/bakery">Bakery</a>
          <a href="/categories/beverages">Beverages</a>
          <a href="/offers" className="offers-link">Special Offers</a>

          {/* AI Features */}
          <a href="/meal-planner">AI Meal Planner</a>
          <a href="/budget-optimizer">AI Budget Optimizer</a>
        </div>
      </nav>
    </header>
  );
}

export default Header;