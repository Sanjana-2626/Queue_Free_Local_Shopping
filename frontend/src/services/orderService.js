import api from "./api";

export const createReservation = (shopId, items) =>
  api.post("/reservations/create", { shopId, items }).then((r) => r.data.reservation);
export const cancelReservation = (id) => api.patch(`/reservations/cancel/${id}`).then((r) => r.data);
export const getMyReservations = () => api.get("/reservations/my-reservations").then((r) => r.data.reservations);
export const getShopReservations = () => api.get("/reservations/shop-reservations").then((r) => r.data);
export const verifyQR = (qrToken) =>
  api.post("/reservations/verify-qr", { qrToken }).then((r) => r.data.reservation);
export const confirmCollection = (id) => api.patch(`/reservations/confirm/${id}`).then((r) => r.data);
