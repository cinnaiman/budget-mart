# Budget Mart — Cloudinary image setup

## What changed
- Admin product form uploads image files to Cloudinary; the browser never receives the Cloudinary API secret.
- Express exposes the protected `POST /api/uploads/image` endpoint for admins only.
- `server/migrateImagesToCloudinary.js` updates existing product and category image fields in MongoDB to Cloudinary secure URLs. It does **not** delete or recreate products, users, carts, or orders.
- Products already hosted on Cloudinary are skipped, so the migration can be rerun to retry failures.

## 1. Create Cloudinary credentials
Create a free Cloudinary account at https://cloudinary.com/ and open the Dashboard. Copy the Cloud name, API Key, and API Secret.

Add these variables to `server/.env` locally and to Railway > your backend service > Variables:

```env
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

Keep the existing `MONGO_URI` and `JWT_SECRET`. Do not commit `.env` or expose the API Secret in Vite/frontend variables.

## 2. Install backend packages
From the `server` folder:

```bash
npm install cloudinary multer
```

## 3. Run the image migration once
Make a MongoDB Atlas backup first. Confirm your local `server/.env` uses the **same MongoDB database as Railway**, then from `server` run:

```bash
node migrateImagesToCloudinary.js
```

The script downloads a distinct representative grocery image for each product using product/category search terms, uploads it to Cloudinary, then updates only that product's `image` field. It also moves category images to Cloudinary. The image provider returns representative search images; they are not guaranteed to be exact branded package photographs. Review important branded items such as Milo and replace those images with official/accurate pack shots where needed.

If some images fail, rerun the same command. Products already migrated to Cloudinary are skipped.

## 4. Deploy
Commit and push the changed project. Railway must redeploy the backend with the new Cloudinary variables. Vercel will rebuild the frontend. No new Vite environment variable is required.

## 5. Test
- Open the admin dashboard and add/edit a product.
- Choose an image file. Wait for the Cloudinary success message and preview.
- Save the product.
- In Cloudinary Media Library, check the `budget-mart/products` and `budget-mart` folders.
- In MongoDB Atlas, product `image` fields should start with `https://res.cloudinary.com/`.

## Safety
The migration updates image URLs only. It does not run `deleteMany`, `insertMany`, or change product IDs. Do not run the old `seed.js` for this migration.
