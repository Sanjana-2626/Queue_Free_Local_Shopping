import api from "./api";

export const registerShop = (shop) => api.post("/shops/register", shop).then((r) => r.data);
