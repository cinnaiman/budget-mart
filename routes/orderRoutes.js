
import express from "express";
import mongoose from "mongoose";

import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

const validObjectId = (id) => mongoose.isValidObjectId(id);

// PLACE ORDER - CUSTOMER
router.post("/", protect, async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { shippingAddress } = req.body;

    if (
      !shippingAddress ||
      !shippingAddress.fullName?.trim() ||
      !shippingAddress.phone?.trim() ||
      !shippingAddress.street?.trim() ||
      !shippingAddress.city?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Full name, phone, street and city are required."
      });
    }

    const deliveryFee = Number(process.env.DELIVERY_FEE ?? 0);

    if (!Number.isFinite(deliveryFee) || deliveryFee < 0) {
      return res.status(500).json({
        success: false,
        message: "Invalid delivery fee configuration."
      });
    }

    let createdOrder;

    await session.withTransaction(async () => {
      const cart = await Cart.findOne({
        user: req.user._id
      }).session(session);

      if (!cart || cart.items.length === 0) {
        const error = new Error("Your cart is empty.");
        error.statusCode = 400;
        throw error;
      }

      const productIds = cart.items.map(item => item.product);

      const products = await Product.find({
        _id: { $in: productIds },
        isActive: true
      }).session(session);

      const productMap = new Map(
        products.map(product => [
          product._id.toString(),
          product
        ])
      );

      const orderItems = [];
      let subtotal = 0;

      for (const cartItem of cart.items) {
        const productId = cartItem.product.toString();
        const product = productMap.get(productId);

        if (!product) {
          const error = new Error(
            "One or more products in your cart are unavailable."
          );
          error.statusCode = 400;
          throw error;
        }

        if (cartItem.quantity > product.stock) {
          const error = new Error(
            `Insufficient stock for ${product.name}. Available: ${product.stock}.`
          );
          error.statusCode = 400;
          throw error;
        }

        const stockUpdate = await Product.updateOne(
          {
            _id: product._id,
            isActive: true,
            stock: { $gte: cartItem.quantity }
          },
          {
            $inc: { stock: -cartItem.quantity }
          },
          { session }
        );

        if (stockUpdate.modifiedCount !== 1) {
          const error = new Error(
            `Stock is no longer available for ${product.name}. Please try again.`
          );
          error.statusCode = 409;
          throw error;
        }

        const itemTotal = product.price * cartItem.quantity;
        subtotal += itemTotal;

        orderItems.push({
          product: product._id,
          name: product.name,
          image: product.image,
          price: product.price,
          quantity: cartItem.quantity
        });
      }

      const totalAmount = subtotal + deliveryFee;

      const orders = await Order.create(
        [{
          user: req.user._id,
          items: orderItems,
          shippingAddress: {
            fullName: shippingAddress.fullName.trim(),
            phone: shippingAddress.phone.trim(),
            street: shippingAddress.street.trim(),
            city: shippingAddress.city.trim(),
            postalCode: shippingAddress.postalCode?.trim() || ""
          },
          subtotal,
          deliveryFee,
          totalAmount,
          paymentMethod: "cash_on_delivery",
          paymentStatus: "pending",
          orderStatus: "placed"
        }],
        { session }
      );

      createdOrder = orders[0];

      await Cart.updateOne(
        { user: req.user._id },
        { $set: { items: [] } },
        { session }
      );
    });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully!",
      order: createdOrder
    });

  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to place order."
    });
  } finally {
    await session.endSession();
  }
});

// CUSTOMER - VIEW OWN ORDERS
router.get("/my-orders", protect, async (req, res) => {
  try {
    const orders = await Order.find({
      user: req.user._id
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      orders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ADMIN - VIEW ALL ORDERS
router.get("/admin/all", protect, adminOnly, async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      orders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ADMIN - UPDATE ORDER STATUS
router.patch(
  "/admin/:id/status",
  protect,
  adminOnly,
  async (req, res) => {
    try {
      const { status } = req.body;

      const allowedStatuses = [
        "placed",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled"
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order status."
        });
      }

      if (!validObjectId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order ID."
        });
      }

      const order = await Order.findByIdAndUpdate(
        req.params.id,
        { $set: { orderStatus: status } },
        { new: true, runValidators: true }
      );

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found."
        });
      }

      res.status(200).json({
        success: true,
        message: "Order status updated successfully.",
        order
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
);

// CUSTOMER - VIEW ONE OF THEIR ORDERS
router.get("/:id", protect, async (req, res) => {
  try {
    if (!validObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID."
      });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found."
      });
    }

    res.status(200).json({
      success: true,
      order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

export default router;
