import mongoose from "mongoose";
import dotenv from "dotenv";
import { createHash } from "node:crypto";
import Product from "./models/Product.js";
import Category from "./models/Category.js";
import cloudinary from "./config/cloudinary.js";

dotenv.config();

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function imageSearchTerms(product) {
  const text = `${product.name} ${product.category?.name || ""}`.toLowerCase();
  const rules = [
    [/milk|yogurt|cheese|butter|cream|eggs/, "milk dairy eggs grocery"],
    [/milo|juice|drink|water|cola|tea|coffee|beverage/, "grocery beverage drink"],
    [/apple|banana|mango|kinnow|orange|guava|grape|watermelon|papaya|lemon|fruit/, "fresh fruit market"],
    [/potato|tomato|onion|carrot|cucumber|spinach|vegetable|capsicum|chilli/, "fresh vegetables market"],
    [/rice|flour|atta|sugar|salt|lentil|daal|pulse|chickpea|beans/, "rice grains pulses grocery"],
    [/biscuit|cookie|chips|snack|chocolate|candy|milo/, "grocery snacks packaged food"],
    [/oil|ghee|spice|masala|sauce|ketchup|vinegar/, "cooking oil spices grocery"],
    [/soap|shampoo|toothpaste|lotion|cream|detergent|cleaner|tissue/, "personal care household products"],
    [/chicken|nugget|fries|frozen|kebab|sausage/, "frozen food grocery"],
    [/bread|bun|cake|rusk|bakery/, "fresh bakery bread"]
  ];
  for (const [regex, terms] of rules) if (regex.test(text)) return terms;
  return "grocery supermarket product";
}

function uploadBuffer(buffer, publicId) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "budget-mart/products",
        public_id: publicId,
        overwrite: true,
        resource_type: "image",
        transformation: [{ width: 1000, height: 1000, crop: "limit" }, { quality: "auto", fetch_format: "auto" }]
      },
      (error, result) => error ? reject(error) : resolve(result)
    );
    stream.end(buffer);
  });
}

async function getImageBuffer(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": "BudgetMartProductImageImporter/1.0" },
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error(`Image source returned HTTP ${response.status}`);
  const type = response.headers.get("content-type") || "";
  if (!type.startsWith("image/")) throw new Error(`Image source returned ${type || "unknown content type"}`);
  return Buffer.from(await response.arrayBuffer());
}

async function migrateProducts() {
  const products = await Product.find({}).populate("category", "name").sort({ _id: 1 });
  console.log(`Found ${products.length} products. Existing Cloudinary images will be kept.`);

  let updated = 0;
  let skipped = 0;
  let failed = 0;

  for (let i = 0; i < products.length; i++) {
    const product = products[i];
    if (product.image?.includes("res.cloudinary.com/")) {
      skipped++;
      continue;
    }

    const hash = createHash("sha1").update(String(product._id)).digest("hex").slice(0, 12);
    const terms = imageSearchTerms(product);
    const source = `https://loremflickr.com/900/900/${encodeURIComponent(`${product.name} ${terms}`)}?lock=${hash}`;

    try {
      const buffer = await getImageBuffer(source);
      const uploaded = await uploadBuffer(buffer, `product-${product._id}`);
      await Product.updateOne({ _id: product._id }, { $set: { image: uploaded.secure_url } });
      updated++;
      console.log(`[${i + 1}/${products.length}] Uploaded: ${product.name}`);
    } catch (error) {
      failed++;
      console.error(`[${i + 1}/${products.length}] FAILED ${product.name}: ${error.message}`);
    }
    await sleep(350);
  }

  console.log(`\nProduct migration complete. Updated: ${updated}; already Cloudinary: ${skipped}; failed: ${failed}.`);
  if (failed) console.log("Run this script again to retry failed products; already migrated products are skipped.");
}

async function migrateCategories() {
  const categories = await Category.find({}).sort({ _id: 1 });
  let updated = 0;
  for (const category of categories) {
    if (category.image?.includes("res.cloudinary.com/")) continue;
    try {
      const hash = createHash("sha1").update(String(category._id)).digest("hex").slice(0, 12);
      const source = `https://loremflickr.com/1000/700/${encodeURIComponent(category.name + " grocery market")}?lock=${hash}`;
      const buffer = await getImageBuffer(source);
      const uploaded = await uploadBuffer(buffer, `category-${category._id}`);
      await Category.updateOne({ _id: category._id }, { $set: { image: uploaded.secure_url } });
      updated++;
      console.log(`Category image uploaded: ${category.name}`);
    } catch (error) {
      console.error(`Category image failed (${category.name}): ${error.message}`);
    }
    await sleep(350);
  }
  console.log(`Category migration complete. Updated: ${updated}.`);
}

async function main() {
  dotenv.config();
  for (const key of ["MONGO_URI", "CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"]) {
    if (!process.env[key]) throw new Error(`${key} is missing from server/.env`);
  }
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB.");
  try {
    await migrateProducts();
    await migrateCategories();
  } finally {
    await mongoose.disconnect();
  }
}

main().catch(error => {
  console.error("Image migration stopped:", error);
  process.exit(1);
});
