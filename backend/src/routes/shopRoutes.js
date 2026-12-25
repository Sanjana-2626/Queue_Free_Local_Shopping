
const express = require("express");
const router = express.Router();

const { registerShop } = require("../controllers/shopController");

const {
    verifyToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Register shop - only authenticated shopkeepers
router.post(
    "/register",
    verifyToken,
    authorizeRoles("SHOPKEEPER"),
    registerShop
);

module.exports = router;
