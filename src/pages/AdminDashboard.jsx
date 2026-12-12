
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest, clearAuth, getCurrentUser, uploadProductImage } from "../services/api";
import "./AdminDashboard.css";

function AdminDashboard() {
  const navigate = useNavigate();
  const user = getCurrentUser();

  const [activeTab, setActiveTab] = useState("products");
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [imageUploading, setImageUploading] = useState(false);

  const [editingProduct, setEditingProduct] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);

  const [productForm, setProductForm] = useState({
    name: "",
    description: "",
    price: "",
    oldPrice: "",
    image: "",
    category: "",
    stock: "",
    isFeatured: false,
    isOnSale: false
  });

  const [categoryForm, setCategoryForm] = useState({
    name: "",
    slug: "",
    description: "",
    image: ""
  });

  useEffect(() => {
    if (!user || user.role !== "admin") {
      navigate("/login");
      return;
    }

    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    setMessage("");

    try {
      const [productData, categoryData, orderData] = await Promise.all([
        apiRequest("/products"),
        apiRequest("/categories"),
        apiRequest("/orders/admin/all")
      ]);

      setProducts(productData.products || []);

      const categoryList = Array.isArray(categoryData)
        ? categoryData
        : categoryData.categories || [];

      setCategories(categoryList);
      setOrders(orderData.orders || []);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    clearAuth();
    navigate("/login");
  };

  // PRODUCT MANAGEMENT

  const handleFormChange = (event) => {
    const { name, value, type, checked } = event.target;

    setProductForm(previous => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value
    }));
  };

  const handleProductImageChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please choose an image file.");
      return;
    }

    setImageUploading(true);
    setMessage("Uploading image to Cloudinary...");
    try {
      const imageUrl = await uploadProductImage(file);
      setProductForm(previous => ({ ...previous, image: imageUrl }));
      setMessage("Image uploaded to Cloudinary successfully.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setImageUploading(false);
      event.target.value = "";
    }
  };

  const resetProductForm = () => {
    setProductForm({
      name: "",
      description: "",
      price: "",
      oldPrice: "",
      image: "",
      category: "",
      stock: "",
      isFeatured: false,
      isOnSale: false
    });

    setEditingProduct(null);
  };

  const handleProductSubmit = async (event) => {
    event.preventDefault();
    if (imageUploading) {
      setMessage("Please wait for the image upload to finish.");
      return;
    }
    setMessage("");

    try {
      const payload = {
        ...productForm,
        price: Number(productForm.price),
        oldPrice: productForm.oldPrice
          ? Number(productForm.oldPrice)
          : null,
        stock: Number(productForm.stock)
      };

      if (
        !payload.name.trim() ||
        !payload.description.trim() ||
        !payload.image.trim() ||
        !payload.category ||
        !Number.isFinite(payload.price) ||
        payload.price < 0 ||
        !Number.isInteger(payload.stock) ||
        payload.stock < 0
      ) {
        setMessage("Please complete all required fields correctly.");
        return;
      }

      if (editingProduct) {
        await apiRequest(`/products/${editingProduct}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });

        setMessage("Product updated successfully.");
      } else {
        await apiRequest("/products", {
          method: "POST",
          body: JSON.stringify(payload)
        });

        setMessage("Product added successfully.");
      }

      resetProductForm();
      await loadDashboard();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const startEditing = (product) => {
    setEditingProduct(product._id);

    setProductForm({
      name: product.name || "",
      description: product.description || "",
      price: product.price ?? "",
      oldPrice: product.oldPrice ?? "",
      image: product.image || "",
      category: product.category?._id || product.category || "",
      stock: product.stock ?? "",
      isFeatured: Boolean(product.isFeatured),
      isOnSale: Boolean(product.isOnSale)
    });

    setActiveTab("products");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteProduct = async (id) => {
    if (!window.confirm("Are you sure you want to deactivate this product?")) {
      return;
    }

    try {
      await apiRequest(`/products/${id}`, {
        method: "DELETE"
      });

      setMessage("Product deactivated successfully.");
      await loadDashboard();
    } catch (error) {
      setMessage(error.message);
    }
  };

  // CATEGORY MANAGEMENT

  const handleCategoryChange = (event) => {
    const { name, value } = event.target;

    setCategoryForm(previous => ({
      ...previous,
      [name]: value
    }));
  };

  const resetCategoryForm = () => {
    setCategoryForm({
      name: "",
      slug: "",
      description: "",
      image: ""
    });

    setEditingCategory(null);
  };

  const handleCategorySubmit = async (event) => {
    event.preventDefault();
    setMessage("");

    const formattedSlug = (
      categoryForm.slug.trim() || categoryForm.name.trim()
    )
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const payload = {
      name: categoryForm.name.trim(),
      slug: formattedSlug,
      description: categoryForm.description.trim(),
      image: categoryForm.image.trim()
    };

    if (!payload.name || !payload.slug) {
      setMessage("Category name is required.");
      return;
    }

    try {
      if (editingCategory) {
        await apiRequest(`/categories/${editingCategory}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });

        setMessage("Category updated successfully.");
      } else {
        await apiRequest("/categories", {
          method: "POST",
          body: JSON.stringify(payload)
        });

        setMessage("Category added successfully.");
      }

      resetCategoryForm();
      await loadDashboard();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const startEditingCategory = (category) => {
    setEditingCategory(category._id);

    setCategoryForm({
      name: category.name || "",
      slug: category.slug || "",
      description: category.description || "",
      image: category.image || ""
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deactivateCategory = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to deactivate this category?"
    );

    if (!confirmed) return;

    try {
      await apiRequest(`/categories/${id}`, {
        method: "DELETE"
      });

      setMessage("Category deactivated successfully.");
      resetCategoryForm();
      await loadDashboard();
    } catch (error) {
      setMessage(error.message);
    }
  };

  // ORDER MANAGEMENT

  const updateOrderStatus = async (orderId, status) => {
    try {
      await apiRequest(`/orders/admin/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status })
      });

      setMessage("Order status updated.");
      await loadDashboard();
    } catch (error) {
      setMessage(error.message);
    }
  };

  if (loading) {
    return <div className="admin-loading">Loading dashboard...</div>;
  }

  return (
    <div className="admin-page">
      <aside className="admin-sidebar">
        <div className="admin-brand">Budget Mart</div>
        <p className="admin-label">ADMIN PANEL</p>

        <button
          className={activeTab === "products" ? "active" : ""}
          onClick={() => setActiveTab("products")}
        >
          Products
        </button>

        <button
          className={activeTab === "categories" ? "active" : ""}
          onClick={() => setActiveTab("categories")}
        >
          Categories
        </button>

        <button
          className={activeTab === "orders" ? "active" : ""}
          onClick={() => setActiveTab("orders")}
        >
          Orders
        </button>

        <button className="admin-logout" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <h1>Admin Dashboard</h1>
            <p>Welcome, {user?.name || "Administrator"}</p>
          </div>

          <button onClick={loadDashboard}>Refresh</button>
        </header>

        {message && (
          <div className="admin-message">{message}</div>
        )}

        <section className="admin-stats">
          <div className="admin-stat">
            <span>Total Products</span>
            <strong>{products.length}</strong>
          </div>

          <div className="admin-stat">
            <span>Categories</span>
            <strong>{categories.length}</strong>
          </div>

          <div className="admin-stat">
            <span>Total Orders</span>
            <strong>{orders.length}</strong>
          </div>
        </section>

        {/* PRODUCTS TAB */}

        {activeTab === "products" && (
          <section className="admin-section">
            <h2>{editingProduct ? "Edit Product" : "Add New Product"}</h2>

            <form className="admin-product-form" onSubmit={handleProductSubmit}>
              <input
                name="name"
                placeholder="Product name"
                value={productForm.name}
                onChange={handleFormChange}
                required
              />

              <textarea
                name="description"
                placeholder="Product description"
                value={productForm.description}
                onChange={handleFormChange}
                required
              />

              <input
                name="price"
                type="number"
                min="0"
                step="0.01"
                placeholder="Price"
                value={productForm.price}
                onChange={handleFormChange}
                required
              />

              <input
                name="oldPrice"
                type="number"
                min="0"
                step="0.01"
                placeholder="Old price (optional)"
                value={productForm.oldPrice}
                onChange={handleFormChange}
              />

              <label className="admin-image-upload">
                Product image (Cloudinary)
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleProductImageChange}
                  disabled={imageUploading}
                  required={!productForm.image}
                />
              </label>
              {imageUploading && <p>Uploading image...</p>}
              {productForm.image && (
                <div className="admin-image-preview">
                  <img src={productForm.image} alt="Product preview" />
                  <span>Image hosted on Cloudinary</span>
                </div>
              )}

              <select
                name="category"
                value={productForm.category}
                onChange={handleFormChange}
                required
              >
                <option value="">Select category</option>
                {categories.map(category => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>

              <input
                name="stock"
                type="number"
                min="0"
                step="1"
                placeholder="Available stock"
                value={productForm.stock}
                onChange={handleFormChange}
                required
              />

              <label>
                <input
                  type="checkbox"
                  name="isFeatured"
                  checked={productForm.isFeatured}
                  onChange={handleFormChange}
                />
                Featured product
              </label>

              <label>
                <input
                  type="checkbox"
                  name="isOnSale"
                  checked={productForm.isOnSale}
                  onChange={handleFormChange}
                />
                On sale
              </label>

              <div className="admin-form-actions">
                <button type="submit">
                  {editingProduct ? "Save Changes" : "Add Product"}
                </button>

                {editingProduct && (
                  <button type="button" onClick={resetProductForm}>
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <h2>Manage Products</h2>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map(product => (
                    <tr key={product._id}>
                      <td>{product.name}</td>
                      <td>Rs. {product.price}</td>
                      <td>{product.stock}</td>
                      <td>
                        <button onClick={() => startEditing(product)}>
                          Edit
                        </button>
                        <button onClick={() => deleteProduct(product._id)}>
                          Deactivate
                        </button>
                      </td>
                    </tr>
                  ))}

                  {products.length === 0 && (
                    <tr>
                      <td colSpan="4">No products available.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* CATEGORIES TAB */}

        {activeTab === "categories" && (
          <section className="admin-section">
            <h2>
              {editingCategory ? "Edit Category" : "Add New Category"}
            </h2>

            <form
              className="admin-product-form admin-category-form"
              onSubmit={handleCategorySubmit}
            >
              <input
                name="name"
                placeholder="Category name"
                value={categoryForm.name}
                onChange={handleCategoryChange}
                required
              />

              <input
                name="slug"
                placeholder="Category slug (e.g. fresh-fruits)"
                value={categoryForm.slug}
                onChange={handleCategoryChange}
              />

              <textarea
                name="description"
                placeholder="Category description"
                value={categoryForm.description}
                onChange={handleCategoryChange}
              />

              <input
                name="image"
                type="url"
                placeholder="Category image URL"
                value={categoryForm.image}
                onChange={handleCategoryChange}
              />

              <div className="admin-form-actions">
                <button type="submit">
                  {editingCategory ? "Save Changes" : "Add Category"}
                </button>

                {editingCategory && (
                  <button type="button" onClick={resetCategoryForm}>
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <h2>Manage Categories</h2>

            <div className="admin-category-grid">
              {categories.map(category => (
                <div className="admin-category-card" key={category._id}>
                  {category.image && (
                    <img
                      src={category.image}
                      alt={category.name}
                      className="admin-category-image"
                    />
                  )}

                  <strong>{category.name}</strong>
                  <span>Slug: {category.slug}</span>

                  {category.description && (
                    <p>{category.description}</p>
                  )}

                  <div className="admin-category-actions">
                    <button
                      type="button"
                      onClick={() => startEditingCategory(category)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => deactivateCategory(category._id)}
                    >
                      Deactivate
                    </button>
                  </div>
                </div>
              ))}

              {categories.length === 0 && (
                <p>No categories available. Add your first category above.</p>
              )}
            </div>
          </section>
        )}

        {/* ORDERS TAB */}

        {activeTab === "orders" && (
          <section className="admin-section">
            <h2>Customer Orders</h2>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Update</th>
                  </tr>
                </thead>

                <tbody>
                  {orders.map(order => (
                    <tr key={order._id}>
                      <td>{order._id.slice(-7).toUpperCase()}</td>
                      <td>
                        {order.user?.name || "Customer"}
                        <br />
                        {order.user?.email || ""}
                      </td>
                      <td>Rs. {order.totalAmount}</td>
                      <td>{order.paymentMethod}</td>
                      <td>{order.orderStatus}</td>
                      <td>
                        <select
                          value={order.orderStatus}
                          onChange={event =>
                            updateOrderStatus(order._id, event.target.value)
                          }
                        >
                          <option value="placed">Placed</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}

                  {orders.length === 0 && (
                    <tr>
                      <td colSpan="6">No orders have been placed yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;
