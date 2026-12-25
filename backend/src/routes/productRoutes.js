const express = require("express");
const router = express.Router();

const {
    addProduct,
    getMyProducts,
    updateProduct,
    deactivateProduct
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

// Update product
router.put(
    "/update/:productId",
    verifyToken,
    authorizeRoles("SHOPKEEPER"),
    updateProduct
);

// Deactivate product
router.patch(
    "/deactivate/:productId",
    verifyToken,
    authorizeRoles("SHOPKEEPER"),
    deactivateProduct
);

module.exports = router;