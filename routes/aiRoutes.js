import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import { generateAIResponse } from "../services/aiService.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";

const router = express.Router();

const DELIVERY_FEE = Number(process.env.DELIVERY_FEE || 100);

const getUserId = (req) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return null;
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    return decoded.id || decoded.userId || decoded._id || null;
  } catch {
    return null;
  }
};

const getProducts = async () => {
  return Product.find({
    isActive: true,
    stock: { $gt: 0 }
  })
    .populate("category", "name")
    .lean();
};

const productForAI = (product) => ({
  id: product._id.toString(),
  name: product.name,
  description: product.description,
  price: product.price,
  oldPrice: product.oldPrice,
  category: product.category?.name || "General",
  stock: product.stock
});

const parseAIJSON = (response) => {
  const cleaned = response
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");

  if (start === -1 || end === -1) {
    throw new Error("AI returned an invalid response.");
  }

  return JSON.parse(cleaned.slice(start, end + 1));
};

const getValidProducts = (ids, products) => {
  const validIds = new Set(
    (ids || []).map((id) => String(id))
  );

  return products.filter((product) =>
    validIds.has(product._id.toString())
  );
};

// Keep your existing Groq test endpoint.
router.post("/test", async (req, res) => {
  try {
    const { message } = req.body;

    const reply = await generateAIResponse({
      instructions:
        "You are Budget Mart's friendly grocery shopping assistant. Give concise and helpful answers.",
      message
    });

    res.status(200).json({
      success: true,
      reply
    });
  } catch (error) {
    console.error("GROQ ERROR:", error.message);

    res.status(500).json({
      success: false,
      message: "AI service could not process your request."
    });
  }
});

// ------------------------------------
// AI MEAL PLANNER
// ------------------------------------
router.post("/meal-plan", async (req, res) => {
  try {
    const budget = Number(req.body.budget);
    const people = Number(req.body.people || 1);
    const days = Number(req.body.days || 1);
    const preferences = String(req.body.preferences || "No specific preference");

    if (!Number.isFinite(budget) || budget <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid budget."
      });
    }

    if (!Number.isInteger(people) || people < 1 || people > 20) {
      return res.status(400).json({
        success: false,
        message: "People must be between 1 and 20."
      });
    }

    if (!Number.isInteger(days) || days < 1 || days > 7) {
      return res.status(400).json({
        success: false,
        message: "Meal plans can be created for 1 to 7 days."
      });
    }

    const products = await getProducts();

    if (!products.length) {
      return res.status(404).json({
        success: false,
        message: "No available products were found."
      });
    }

    const catalogue = products.map(productForAI);

    const response = await generateAIResponse({
      instructions: `
You are Budget Mart's meal planning assistant.

Create a practical meal plan using ONLY the supplied grocery products.

Return valid JSON only, in this exact structure:
{
  "title": "Plan title",
  "summary": "Short explanation",
  "days": [
    {
      "day": 1,
      "meals": [
        {
          "meal": "Breakfast",
          "name": "Meal name",
          "description": "Short preparation idea",
          "productIds": ["PRODUCT_ID"]
        }
      ]
    }
  ],
  "productIds": ["PRODUCT_ID"]
}

Rules:
- Include breakfast, lunch and dinner for each requested day.
- Consider the number of people and dietary preferences.
- Only use IDs from the supplied catalogue.
- Do not invent products or prices.
- Keep the plan practical and affordable.
- Include a useful variety of meals.
      `,
      message: JSON.stringify({
        budget,
        people,
        days,
        preferences,
        products: catalogue
      })
    });

    const plan = parseAIJSON(response);
    const selectedProducts = getValidProducts(
      plan.productIds,
      products
    );

    const total = selectedProducts.reduce(
      (sum, product) => sum + product.price,
      0
    );

    res.json({
      success: true,
      plan: {
        ...plan,
        productIds: selectedProducts.map((p) => p._id.toString())
      },
      products: selectedProducts,
      subtotal: total,
      deliveryFee: DELIVERY_FEE,
      totalAmount: total + DELIVERY_FEE,
      withinBudget: total + DELIVERY_FEE <= budget
    });
  } catch (error) {
    console.error("MEAL PLANNER ERROR:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not generate a meal plan. Please try again."
    });
  }
});

// ------------------------------------
// PERSONALIZED RECOMMENDATIONS
// ------------------------------------
router.get("/recommendations", async (req, res) => {
  try {
    const userId = getUserId(req);
    const products = await getProducts();

    if (!products.length) {
      return res.json({
        success: true,
        recommendations: [],
        message: "No products are currently available."
      });
    }

    let previousPurchases = [];

    if (userId && mongoose.isValidObjectId(userId)) {
      const orders = await Order.find({
        user: userId,
        orderStatus: { $ne: "cancelled" }
      })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean();

      previousPurchases = orders.flatMap((order) =>
        order.items.map((item) => ({
          productId: item.product?.toString(),
          name: item.name,
          quantity: item.quantity
        }))
      );
    }

    let selectedProducts = [];

    if (previousPurchases.length) {
      const response = await generateAIResponse({
        instructions: `
You are a grocery recommendation assistant.

Recommend products from the supplied catalogue based on the customer's purchase history.

Return valid JSON only:
{
  "productIds": ["PRODUCT_ID"],
  "reason": "A short explanation of the recommendations"
}

Rules:
- Only return product IDs from the catalogue.
- Do not recommend unavailable products.
- Suggest complementary products and useful alternatives.
- Do not recommend products the customer has already purchased unless appropriate.
- Return at most 6 product IDs.
        `,
        message: JSON.stringify({
          purchaseHistory: previousPurchases,
          catalogue: products.map(productForAI)
        })
      });

      const result = parseAIJSON(response);

      selectedProducts = getValidProducts(
        result.productIds,
        products
      ).slice(0, 6);
    }

    // New customers or invalid AI selections get featured products.
    if (!selectedProducts.length) {
      selectedProducts = products
        .filter((product) => product.isFeatured)
        .slice(0, 6);
    }

    if (!selectedProducts.length) {
      selectedProducts = products.slice(0, 6);
    }

    res.json({
      success: true,
      recommendations: selectedProducts
    });
  } catch (error) {
    console.error("RECOMMENDATIONS ERROR:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not load recommendations."
    });
  }
});

// ------------------------------------
// AI BUDGET OPTIMIZER
// ------------------------------------
router.post("/budget-optimizer", async (req, res) => {
  try {
    const budget = Number(req.body.budget);
    const category = String(req.body.category || "All categories");
    const preferences = String(req.body.preferences || "No specific preference");

    if (!Number.isFinite(budget) || budget <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid budget."
      });
    }

    const allProducts = await getProducts();

    const products = category === "All categories"
      ? allProducts
      : allProducts.filter(
          (product) => product.category?.name === category
        );

    if (!products.length) {
      return res.status(404).json({
        success: false,
        message: "No available products found for this category."
      });
    }

    const response = await generateAIResponse({
      instructions: `
You are Budget Mart's grocery budget optimizer.

Select useful grocery products from the supplied catalogue.

Return valid JSON only:
{
  "productIds": ["PRODUCT_ID"],
  "explanation": "Short explanation of your choices"
}

Rules:
- Only use IDs from the supplied catalogue.
- Select products that fit the customer's budget.
- Prioritize useful everyday groceries and variety.
- Do not invent prices or products.
- Return each product ID only once.
      `,
      message: JSON.stringify({
        budget,
        category,
        preferences,
        products: products.map(productForAI)
      })
    });

    const result = parseAIJSON(response);

    let selectedProducts = getValidProducts(
      result.productIds,
      products
    );

    // Enforce the actual budget using database prices.
    let total = 0;
    const affordableProducts = [];

    for (const product of selectedProducts) {
      if (total + product.price <= budget) {
        affordableProducts.push(product);
        total += product.price;
      }
    }

    // If AI returns no usable products, use an affordable fallback.
    if (!affordableProducts.length) {
      const sortedProducts = [...products].sort(
        (a, b) => a.price - b.price
      );

      for (const product of sortedProducts) {
        if (total + product.price <= budget) {
          affordableProducts.push(product);
          total += product.price;
        }
      }
    }

    res.json({
      success: true,
      explanation: result.explanation || "Your affordable grocery list is ready.",
      products: affordableProducts,
      subtotal: total,
      deliveryFee: DELIVERY_FEE,
      totalAmount: total + DELIVERY_FEE,
      withinBudget: total + DELIVERY_FEE <= budget,
      budget
    });
  } catch (error) {
    console.error("BUDGET OPTIMIZER ERROR:", error.message);

    res.status(500).json({
      success: false,
      message: "Could not optimize your budget. Please try again."
    });
  }
});

export default router;