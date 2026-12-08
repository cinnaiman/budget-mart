import "./Hero.css";

function Hero() {
  return (
    <section className="hero-section">
      <div className="hero-content">
        <span className="hero-label">FRESHNESS YOU CAN TRUST</span>

        <h1>
          Fresh Choices.
          <br />
          Better Prices.
        </h1>

        <p>
          Everything you need for your home, all in one place.
          Enjoy fresh groceries at prices you'll love.
        </p>

        <a href="/products" className="hero-button">
          Shop Now →
        </a>

        <div className="hero-note">
          Fresh groceries delivered to your doorstep
        </div>
      </div>

      <div className="hero-image">
        <img
          src="https://images.unsplash.com/photo-1542838132-92c53300491e"
          alt="Fresh fruits and vegetables"
        />
      </div>
    </section>
  );
}

export default Hero;