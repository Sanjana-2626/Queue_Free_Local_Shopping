
const express = require("express");
const router = express.Router();

const {
    addProduct,
    getMyProducts
} = require("../controllers/productController");

const {
    verifyToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Add product
router.post(
    "/add",
    verifyToken,
    authorizeRoles("SHOPKEEPER"),
    addProduct
);

// Get shopkeeper's products
router.get(
    "/my-products",
    verifyToken,
    authorizeRoles("SHOPKEEPER"),
    getMyProducts
);

module.exports = router;

