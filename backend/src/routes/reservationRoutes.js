
const express = require("express");
const router = express.Router();

const {
    createReservation,
    cancelReservation,
    getMyReservations,
    verifyReservationQR,
    confirmCollection,
    getShopReservations
} = require("../controllers/reservationController");

const {
    verifyToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Create reservation (Customer only)
router.post(
    "/create",
    verifyToken,
    authorizeRoles("CUSTOMER"),
    createReservation
);

// Cancel reservation (Customer only)
router.patch(
    "/cancel/:reservationId",
    verifyToken,
    authorizeRoles("CUSTOMER"),
    cancelReservation
);

// Customer - View my reservations
router.get(
    "/my-reservations",
    verifyToken,
    authorizeRoles("CUSTOMER"),
    getMyReservations
);

// Shopkeeper - View shop reservations
router.get(
    "/shop-reservations",
    verifyToken,
    authorizeRoles("SHOPKEEPER"),
    getShopReservations
);

// Shopkeeper - Verify reservation QR code
router.post(
    "/verify-qr",
    verifyToken,
    authorizeRoles("SHOPKEEPER"),
    verifyReservationQR
);


router.patch(
    "/confirm/:reservationId",
    verifyToken,
    authorizeRoles("SHOPKEEPER"),
    confirmCollection
);

module.exports = router;
