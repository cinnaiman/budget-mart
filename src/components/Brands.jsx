
import "./Brands.css";

const brands = ["Nestlé", "Unilever", "Dalda", "National", "K&N's", "Tapal"];

function Brands() {
  return (
    <section className="brands-section">
      <div className="brands-heading">
        <span className="section-label">BRANDS YOU TRUST</span>
        <h2>Our Featured Brands</h2>
      </div>

      <div className="brands-grid">
        {brands.map((brand) => (
          <div className="brand-card" key={brand}>
            {brand}
          </div>
        ))}
      </div>
    </section>
  );
}

export default Brands;

