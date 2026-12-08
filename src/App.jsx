
import { useEffect, useState } from "react";
import { Routes, Route, useNavigate } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminDashboard from "./pages/AdminDashboard";
import Products from "./pages/Products";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Orders from "./pages/Orders";
import Chatbot from "./components/Chatbot";
import MealPlanner from "./pages/MealPlanner";
import BudgetOptimizer from "./pages/BudgetOptimizer";
import Recommendations from "./components/Recommendations";

import Header from "./components/Header";
import Hero from "./components/Hero";
import Categories from "./components/Categories";
import WeeklyDeals from "./components/WeeklyDeals";
import PopularProducts from "./components/PopularProducts";
import Brands from "./components/Brands";
import Footer from "./components/Footer";

import { apiRequest, getToken } from "./services/api";

function HomePage() {
  const [cartCount, setCartCount] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const loadCartCount = async () => {
      if (!getToken()) {
        setCartCount(0);
        return;
      }

      try {
        const data = await apiRequest("/cart");
        const items = data.items || [];

        setCartCount(
          items.reduce((total, item) => total + (item.quantity || 0), 0)
        );
      } catch (error) {
        console.error("Could not load cart count:", error.message);
      }
    };

    loadCartCount();
  }, []);

  async function handleAddToCart(product) {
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
    } catch (error) {
      alert(error.message || "Could not add product to cart.");
    }
  }

  return (
    <>
      <Header cartCount={cartCount} />
      <main>
        <Hero />
        <Categories />
        <WeeklyDeals onAddToCart={handleAddToCart} />
        <PopularProducts onAddToCart={handleAddToCart} />
        <Recommendations onAddToCart={handleAddToCart} />
        <Brands />
      </main>
      <Footer />
    </>
  );
}

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<Products />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/meal-planner" element={<MealPlanner />} />
        <Route path="/budget-optimizer" element={<BudgetOptimizer />} />
      </Routes>

      <Chatbot />
    </>
  );
}

export default App;
