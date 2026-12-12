
import express from "express";
import Category from "../models/Category.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

// GET: Fetch all active categories
router.get("/", async (req, res) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({
      name: 1
    });

    res.status(200).json(categories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET: Fetch one active category
router.get("/:id", async (req, res) => {
  try {
    const category = await Category.findOne({
      _id: req.params.id,
      isActive: true
    });

    if (!category) {
      return res.status(404).json({ message: "Category not found." });
    }

    res.status(200).json(category);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST: Add a category (admin only)
router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const { name, description, image, slug } = req.body;

    if (!name?.trim() || !slug?.trim()) {
      return res.status(400).json({
        message: "Category name and slug are required."
      });
    }

    const formattedSlug = slug
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-");

    const existingCategory = await Category.findOne({
      $or: [
        { name: name.trim() },
        { slug: formattedSlug }
      ]
    });

    if (existingCategory) {
      return res.status(409).json({
        message: "A category with this name or slug already exists."
      });
    }

    const category = await Category.create({
      name: name.trim(),
      description,
      image,
      slug: formattedSlug
    });

    res.status(201).json({
      message: "Category created successfully.",
      category
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT: Update a category (admin only)
router.put("/:id", protect, adminOnly, async (req, res) => {
  try {
    const { name, description, image, slug } = req.body;

    if (!name?.trim() || !slug?.trim()) {
      return res.status(400).json({
        message: "Category name and slug are required."
      });
    }

    const formattedSlug = slug
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-");

    const duplicate = await Category.findOne({
      _id: { $ne: req.params.id },
      $or: [
        { name: name.trim() },
        { slug: formattedSlug }
      ]
    });

    if (duplicate) {
      return res.status(409).json({
        message: "Another category already uses this name or slug."
      });
    }

    const category = await Category.findByIdAndUpdate(
      req.params.id,
      {
        name: name.trim(),
        description,
        image,
        slug: formattedSlug
      },
      { new: true, runValidators: true }
    );

    if (!category) {
      return res.status(404).json({ message: "Category not found." });
    }

    res.status(200).json({
      message: "Category updated successfully.",
      category
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE: Deactivate a category (admin only)
router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!category) {
      return res.status(404).json({ message: "Category not found." });
    }

    res.status(200).json({
      message: "Category deactivated successfully."
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
