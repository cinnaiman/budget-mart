
import "./Footer.css";

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-about">
          <a href="/" className="footer-logo">
            Budget<span>Mart</span>
          </a>

          <p>
            Your everyday grocery destination.
            Fresh products, quality choices and prices
            that make shopping easier.
          </p>
        </div>

        <div className="footer-column">
          <h3>Quick Links</h3>
          <a href="/">Home</a>
          <a href="/products">Shop All</a>
          <a href="/offers">Special Offers</a>
          <a href="/about">About Us</a>
        </div>

        <div className="footer-column">
          <h3>Customer Service</h3>
          <a href="/contact">Contact Us</a>
          <a href="/delivery">Delivery Information</a>
          <a href="/returns">Returns Policy</a>
          <a href="/faq">FAQs</a>
        </div>

        <div className="footer-column">
          <h3>Contact</h3>
          <p>Email: support@budgetmart.com</p>
          <p>Phone: +92 300 1234567</p>
          <p>Pakistan</p>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© 2026 Budget Mart. All rights reserved.</p>
        <p>Freshness Every Day.</p>
      </div>
    </footer>
  );
}

export default Footer;
