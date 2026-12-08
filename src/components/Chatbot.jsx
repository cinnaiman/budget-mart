import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest, getToken } from "../services/api";
import "./Chatbot.css";

function Chatbot() {
  const navigate = useNavigate();
  const [addingProductId, setAddingProductId] = useState(null);
  const [addedProductIds, setAddedProductIds] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "Hello! Welcome to Budget Mart. I'm your shopping assistant. What groceries are you looking for today?"
    }
  ]);
  const [loading, setLoading] = useState(false);

  async function sendMessage(event) {
    event.preventDefault();

    const userMessage = message.trim();

    if (!userMessage || loading) return;

    setMessages((previous) => [
      ...previous,
      { sender: "user", text: userMessage }
    ]);

    setMessage("");
    setLoading(true);

    try {
      const data = await apiRequest("/chat", {
        method: "POST",
        body: JSON.stringify({ message: userMessage })
      });

      setMessages((previous) => [
        ...previous,
        {
          sender: "bot",
          text: data.reply || "I couldn't understand that. Please try again.",
          products: data.products || []
        }
      ]);
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          sender: "bot",
          text: error.message || "Sorry, something went wrong. Please try again."
        }
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddToCart(product) {
    if (!getToken()) {
      alert("Please log in to add products to your cart.");
      navigate("/login");
      return;
    }

    if (product.stock <= 0) {
      alert("Sorry, this product is currently out of stock.");
      return;
    }

    try {
      setAddingProductId(product._id);

      await apiRequest("/cart/add", {
        method: "POST",
        body: JSON.stringify({
          productId: product._id,
          quantity: 1
        })
      });

      setAddedProductIds((previous) => [
        ...previous,
        product._id
      ]);

      setMessages((previous) => [
        ...previous,
        {
          sender: "bot",
          text: `${product.name} has been added to your cart successfully!`
        }
      ]);
    } catch (error) {
      alert(error.message || "Could not add this product to your cart.");
    } finally {
      setAddingProductId(null);
    }
  }

  return (
    <div className="chatbot-container">
      {isOpen && (
        <section className="chatbot-window">
          <div className="chatbot-header">
            <div>
              <h3>Budget Mart Assistant</h3>
              <span>Here to help you shop</span>
            </div>

            <button
              className="chatbot-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close chatbot"
            >
              ×
            </button>
          </div>

          <div className="chatbot-messages">
            {messages.map((item, index) => (
              <div
                className={`chat-message ${item.sender}`}
                key={index}
              >
                <div className="chat-message-text">{item.text}</div>

                {item.products?.length > 0 && (
                  <div className="chatbot-products">
                    {item.products.map((product) => (
                      <div className="chatbot-product" key={product._id}>
                        {product.image && (
                          <img
                            src={product.image}
                            alt={product.name}
                          />
                        )}

                        <div className="chatbot-product-info">
                          <strong>{product.name}</strong>

                          <p>Rs. {product.price}</p>

                          <span>
                            {product.stock > 0
                              ? "In stock"
                              : "Out of stock"}
                          </span>

                          <button
                            className="chatbot-add-button"
                            disabled={
                              product.stock <= 0 ||
                              addingProductId === product._id ||
                              addedProductIds.includes(product._id)
                            }
                            onClick={() => handleAddToCart(product)}
                          >
                            {addingProductId === product._id
                              ? "Adding..."
                              : addedProductIds.includes(product._id)
                              ? "Added ✓"
                              : product.stock <= 0
                              ? "Out of Stock"
                              : "Add to Cart"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="chat-message bot">
                <div className="chat-message-text">Finding an answer...</div>
              </div>
            )}
          </div>

          <form className="chatbot-input" onSubmit={sendMessage}>
            <input
              type="text"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Ask me about groceries..."
              maxLength={500}
              disabled={loading}
            />

            <button type="submit" disabled={loading || !message.trim()}>
              Send
            </button>
          </form>
        </section>
      )}

      <button
        className={`chatbot-toggle ${isOpen ? "chatbot-toggle-open" : ""}`}
        onClick={() => setIsOpen((open) => !open)}
        aria-label={isOpen ? "Close shopping assistant" : "Ask Budget Mart"}
      >
        {isOpen ? (
          <span className="chatbot-close-label">×</span>
        ) : (
          <>
            <span className="chatbot-icon">💬</span>
            <span className="chatbot-toggle-text">
              <strong>Ask Me Anything!</strong>
              <small>I'm here to help you shop</small>
            </span>
          </>
        )}
      </button>
    </div>
  );
}

export default Chatbot;
