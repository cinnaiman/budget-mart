import { useState } from "react";
import { generateMealPlan } from "../services/aiService";
import "./AIPage.css";

function MealPlanner() {
  const [budget, setBudget] = useState("");
  const [people, setPeople] = useState("2");
  const [days, setDays] = useState("1");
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
      const data = await generateMealPlan({
        budget: Number(budget),
        people: Number(people),
        days: Number(days),
        preferences
      });

      setResult(data);
    } catch (err) {
      setError(err.message || "Could not create your meal plan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ai-page">
      <div className="ai-page-heading">
        <span className="ai-eyebrow">BUDGET MART AI</span>
        <h1>AI Meal Planner</h1>
        <p>Plan meals around your budget and grocery preferences.</p>
      </div>

      <form className="ai-form" onSubmit={handleSubmit}>
        <label>
          Your budget (Rs.)
          <input
            type="number"
            min="1"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder="e.g. 3000"
            required
          />
        </label>

        <label>
          Number of people
          <input
            type="number"
            min="1"
            max="20"
            value={people}
            onChange={(e) => setPeople(e.target.value)}
            required
          />
        </label>

        <label>
          Number of days
          <select
            value={days}
            onChange={(e) => setDays(e.target.value)}
          >
            {[1, 2, 3, 4, 5, 6, 7].map((day) => (
              <option key={day} value={day}>
                {day} {day === 1 ? "day" : "days"}
              </option>
            ))}
          </select>
        </label>

        <label>
          Food preferences
          <textarea
            value={preferences}
            onChange={(e) => setPreferences(e.target.value)}
            placeholder="e.g. vegetarian, high protein, no spicy food"
          />
        </label>

        <button type="submit" disabled={loading}>
          {loading ? "Creating your plan..." : "Generate Meal Plan"}
        </button>
      </form>

      {error && <p className="ai-error">{error}</p>}

      {result && (
        <section className="ai-results">
          <h2>{result.plan?.title || "Your Meal Plan"}</h2>
          <p>{result.plan?.summary}</p>

          {result.plan?.days?.map((day) => (
            <div className="ai-day" key={day.day}>
              <h3>Day {day.day}</h3>

              {day.meals?.map((meal, index) => (
                <div className="ai-meal" key={index}>
                  <strong>{meal.meal}: {meal.name}</strong>
                  <p>{meal.description}</p>
                </div>
              ))}
            </div>
          ))}

          <h3>Suggested groceries</h3>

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
            <p>
              {result.withinBudget
                ? "This plan fits your budget, including delivery."
                : "This plan exceeds your budget when delivery is included."}
            </p>
          </div>
        </section>
      )}
    </div>
  );
}

export default MealPlanner;