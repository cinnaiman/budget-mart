import mongoose from "mongoose";
import dotenv from "dotenv";
import Product from "./models/Product.js";
import Category from "./models/Category.js";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const categories = require("./data/categories.json");
const products = require("./data/products.json");

dotenv.config();

async function seedDatabase() {
  try {
    if (!process.env.MONGO_URI) throw new Error("MONGO_URI is missing from server/.env");
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    // Upsert categories by slug; preserve existing category IDs.
    const categoryIds = {};
    for (const category of categories) {
      const saved = await Category.findOneAndUpdate(
        { slug: category.slug },
        { $set: category },
        { new: true, upsert: true, runValidators: true }
      );
      categoryIds[category.slug] = saved._id;
    }

    // Deletes ONLY product documents. Users, orders and carts are untouched.
    const deleted = await Product.deleteMany({});
    console.log(`Deleted ${deleted.deletedCount} existing products`);

    const docs = products.map(({ category, ...p }) => {
      if (!categoryIds[category]) throw new Error(`Unknown category: ${category}`);
      return { ...p, category: categoryIds[category] };
    });

    await Product.insertMany(docs);
    console.log(`Inserted ${docs.length} products`);
  } catch (err) {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
seedDatabase();
