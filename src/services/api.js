const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

export const getToken = () => localStorage.getItem("budgetmart_token");

export const saveAuth = (token, user) => {
  localStorage.setItem("budgetmart_token", token);
  localStorage.setItem("budgetmart_user", JSON.stringify(user));
};

export const clearAuth = () => {
  localStorage.removeItem("budgetmart_token");
  localStorage.removeItem("budgetmart_user");
};

export const getCurrentUser = () => {
  try {
    return JSON.parse(localStorage.getItem("budgetmart_user"));
  } catch {
    return null;
  }
};

export const apiRequest = async (endpoint, options = {}) => {
  const token = getToken();

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
};

// Uploads an image to the protected backend endpoint; Cloudinary credentials stay on the server.
export const uploadProductImage = async (file) => {
  const token = getToken();
  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(`${API_BASE_URL}/uploads/image`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Image upload failed.");
  return data.image;
};
