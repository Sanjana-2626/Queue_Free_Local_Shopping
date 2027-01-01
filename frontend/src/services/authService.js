import api from "./api";

export const register = (details) => api.post("/auth/register", details).then((r) => r.data);
export const login = (email, password) => api.post("/auth/login", { email, password }).then((r) => r.data);
