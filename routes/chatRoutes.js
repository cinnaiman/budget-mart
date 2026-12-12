import express from "express";
import jwt from "jsonwebtoken";

import Product from "../models/Product.js";
import Order from "../models/Order.js";
import { generateAIResponse } from "../services/aiService.js";

const router = express.Router();

function getAuthenticatedUser(req) {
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
}

router.post("/", async (req, res) => {
  try {
    const message = req.body.message?.trim();

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        success: false,
        message: "Please enter a message."
      });
    }

    if (message.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Your message is too long."
      });
    }

    const lowerMessage = message.toLowerCase();

    // Delivery information
    if (
      lowerMessage.includes("delivery") ||
      lowerMessage.includes("shipping") ||
      lowerMessage.includes("delivery fee")
    ) {
      return res.json({
        success: true,
        reply: "Budget Mart charges a flat delivery fee of Rs. 100 per order."
      });
    }

    // Order tracking
    if (
      lowerMessage.includes("track order") ||
      lowerMessage.includes("order status") ||
      lowerMessage.includes("my order") ||
      lowerMessage.includes("where is my order")
    ) {
      const userId = getAuthenticatedUser(req);

      if (!userId) {
        return res.json({
          success: true,
          reply: "Please log in to check your order status."
        });
      }

      const order = await Order.findOne({
        user: userId
      })
        .sort({ createdAt: -1 })
        .select("orderStatus totalAmount createdAt");

      if (!order) {
        return res.json({
          success: true,
          reply: "I couldn't find an order on your account."
        });
      }

      return res.json({
        success: true,
        reply: `Your latest order is currently ${order.orderStatus}. Your order total was Rs. ${order.totalAmount}.`
      });
    }

    // Retrieve real, available products
    const products = await Product.find({
      isActive: true,
      stock: { $gt: 0 }
    })
      .populate("category", "name")
      .limit(100)
      .lean();

    const catalogue = products.map((product) => ({
      id: product._id.toString(),
      name: product.name,
      description: product.description,
      price: product.price,
      oldPrice: product.oldPrice,
      category: product.category?.name || "General",
      stock: product.stock
    }));

    const response = await generateAIResponse({
      instructions: `
You are Budget Mart's friendly AI grocery shopping assistant.

Help customers with:
- Finding grocery products
- Product recommendations
- Affordable grocery options
- Product categories
- Discounts
- General grocery questions

You have access to the actual product catalogue in the user's message.

Return valid JSON only:
{
  "reply": "Your helpful response to the customer",
  "productIds": ["PRODUCT_ID"]
}

Rules:
- Only recommend product IDs from the supplied catalogue.
- Never invent products, prices, discounts or stock.
- Use actual prices from the catalogue.
- Recommend no more than 6 products.
- If the customer asks for a product, recommend matching products.
- If no suitable product exists, explain that politely.
- Keep replies friendly and concise.
      `,
      message: JSON.stringify({
        customerMessage: message,
        catalogue
      })
    });

    const cleaned = response
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start === -1 || end === -1) {
      throw new Error("Invalid AI response.");
    }

    const result = JSON.parse(cleaned.slice(start, end + 1));

    const selectedIds = new Set(
      (result.productIds || []).map(String)
    );

    const recommendedProducts = products
      .filter((product) =>
        selectedIds.has(product._id.toString())
      )
      .slice(0, 6)
      .map((product) => ({
        _id: product._id,
        name: product.name,
        price: product.price,
        oldPrice: product.oldPrice,
        image: product.image,
        stock: product.stock,
        category: product.category?.name || "General"
      }));

    return res.json({
      success: true,
      reply: result.reply || "How can I help you with your groceries?",
      products: recommendedProducts
    });
  } catch (error) {
    console.error("CHATBOT ERROR:", error.message);

    return res.status(500).json({
      success: false,
      message: "The shopping assistant is temporarily unavailable."
    });
  }
});

export default router;