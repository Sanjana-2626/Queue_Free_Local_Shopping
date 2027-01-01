import api from "./api";

// The backend has no "list all" route. "*" normalises to an empty search, which matches every product.
export const getAvailableProducts = () =>
  api.get("/products/search", { params: { query: "*" } }).then((r) => r.data.products);

export const getMyProducts = () => api.get("/products/my-products").then((r) => r.data.products);
export const addProduct = (product) => api.post("/products/add", product).then((r) => r.data);
export const updateProduct = (id, updates) => api.put(`/products/update/${id}`, updates).then((r) => r.data);
export const deactivateProduct = (id) => api.patch(`/products/deactivate/${id}`).then((r) => r.data);
export const recordOfflineSale = (id, quantity) =>
  api.patch(`/products/record-offline-sale/${id}`, { quantity }).then((r) => r.data);
