import { useState } from "react";
import { optimizeBudget } from "../services/aiService";
import "./AIPage.css";

function BudgetOptimizer() {
  const [budget, setBudget] = useState("");
  const [category, setCategory] = useState("All categories");
  const [preferences, setPreferences] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const data = await optimizeBudget({
        budget: Number(budget),
        category,
        preferences
      });

      setResult(data);
    } catch (err) {
      setError(err.message || "Could not optimize your budget.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ai-page">
      <div className="ai-page-heading">
        <span className="ai-eyebrow">BUDGET MART AI</span>
        <h1>Smart Budget Optimizer</h1>
        <p>Find groceries that make the most of your available budget.</p>
      </div>

      <form className="ai-form" onSubmit={handleSubmit}>
        <label>
          Your budget (Rs.)
          <input
            type="number"
            min="1"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder="e.g. 2000"
            required
          />
        </label>

        <label>
          Product category
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option>All categories</option>
            <option>Fruits</option>
            <option>Vegetables</option>
            <option>Dairy</option>
            <option>Bakery</option>
            <option>Beverages</option>
            <option>Snacks</option>
          </select>
        </label>

        <label>
          Preferences
          <textarea
            value={preferences}
            onChange={(e) => setPreferences(e.target.value)}
            placeholder="e.g. essential groceries, healthy food, family shopping"
          />
        </label>

        <button type="submit" disabled={loading}>
          {loading ? "Optimizing..." : "Optimize My Budget"}
        </button>
      </form>

      {error && <p className="ai-error">{error}</p>}

      {result && (
        <section className="ai-results">
          <h2>Your Smart Grocery List</h2>
          <p>{result.explanation}</p>

          <div className="ai-product-list">
            {result.products?.map((product) => (
              <div className="ai-product" key={product._id}>
                {product.image && (
                  <img src={product.image} alt={product.name} />
                )}
                <div>
                  <strong>{product.name}</strong>
                  <p>Rs. {product.price}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="ai-total">
            <p>Products subtotal: Rs. {result.subtotal}</p>
            <p>Delivery: Rs. {result.deliveryFee}</p>
            <strong>Total: Rs. {result.totalAmount}</strong>
            <p>Your budget: Rs. {result.budget}</p>
            <p>
              {result.withinBudget
                ? "Your list fits your budget, including delivery."
                : "Your product list fits, but delivery takes the total over your budget."}
            </p>
          </div>
        </section>
      )}
    </div>
  );
}

export default BudgetOptimizer;