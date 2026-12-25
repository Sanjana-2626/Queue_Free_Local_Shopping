
const Product = require("../models/Product");
const Shop = require("../models/Shop");

// Add a new product
const addProduct = async (req, res) => {
    try {
        const {
            productName,
            category,
            description,
            price,
            totalStock,
            imageUrl
        } = req.body;

        // Validate required fields
        if (
            !productName ||
            !category ||
            price === undefined ||
            totalStock === undefined
        ) {
            return res.status(400).json({
                message: "Please provide all required product details"
            });
        }

        // Validate price
        if (!Number.isFinite(price) || price < 0) {
            return res.status(400).json({
                message: "Price must be a valid non-negative number"
            });
        }

        // Validate stock
        if (!Number.isInteger(totalStock) || totalStock < 0) {
            return res.status(400).json({
                message: "Stock must be a non-negative whole number"
            });
        }

        // Find the logged-in shopkeeper's shop
        const shop = await Shop.findOne({
            ownerId: req.user.userId,
            isActive: true
        });

        if (!shop) {
            return res.status(404).json({
                message: "No active shop found. Please register your shop first."
            });
        }

        // Create product
        const newProduct = await Product.create({
            shopId: shop._id,
            productName,
            category,
            description: description || "",
            price,
            totalStock,
            availableStock: totalStock,
            reservedStock: 0,
            imageUrl: imageUrl || ""
        });

        return res.status(201).json({
            message: "Product added successfully",
            product: newProduct
        });

    } catch (error) {
        console.error("Add Product Error:", error);

        return res.status(500).json({
            message: "Server error while adding product"
        });
    }
};



const getMyProducts = async (req, res) => {
    try {
        // Find the logged-in shopkeeper's shop
        const shop = await Shop.findOne({
            ownerId: req.user.userId
        });

        if (!shop) {
            return res.status(404).json({
                message: "Shop not found"
            });
        }

        // Find all products belonging to that shop
        const products = await Product.find({
            shopId: shop._id
        });

        return res.status(200).json({
            message: "Products retrieved successfully",
            count: products.length,
            products
        });

    } catch (error) {
        console.error("Get Products Error:", error);

        return res.status(500).json({
            message: "Server error while retrieving products"
        });
    }
};


module.exports = {
    addProduct,
    getMyProducts
};
