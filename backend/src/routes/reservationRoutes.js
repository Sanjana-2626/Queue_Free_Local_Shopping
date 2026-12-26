
const express = require("express");
const router = express.Router();

const {
    createReservation,
    cancelReservation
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

module.exports = router;
