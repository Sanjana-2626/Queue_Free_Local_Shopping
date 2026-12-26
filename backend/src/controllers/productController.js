
const Product = require("../models/Product");
const Shop = require("../models/Shop");
const normalizeSearchText = require("../utils/searchUtils");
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



const updateProduct = async (req, res) => {
    try {
        const { productId } = req.params;

        const {
            productName,
            category,
            description,
            price,
            imageUrl,
            isActive
        } = req.body;

        // Find the logged-in shopkeeper's shop
        const shop = await Shop.findOne({
            ownerId: req.user.userId
        });

        if (!shop) {
            return res.status(404).json({
                message: "Shop not found"
            });
        }

        // Prepare only the allowed fields for update
        const updates = {};

        if (productName !== undefined) {
            if (typeof productName !== "string" || !productName.trim()) {
                return res.status(400).json({
                    message: "Product name cannot be empty"
                });
            }
            updates.productName = productName.trim();
        }

        if (category !== undefined) {
            if (typeof category !== "string" || !category.trim()) {
                return res.status(400).json({
                    message: "Category cannot be empty"
                });
            }
            updates.category = category.trim();
        }

        if (description !== undefined) {
            updates.description = description;
        }

        if (price !== undefined) {
            if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
                return res.status(400).json({
                    message: "Price must be a valid non-negative number"
                });
            }
            updates.price = price;
        }

        if (imageUrl !== undefined) {
            updates.imageUrl = imageUrl;
        }

        if (isActive !== undefined) {
            if (typeof isActive !== "boolean") {
                return res.status(400).json({
                    message: "isActive must be a boolean"
                });
            }
            updates.isActive = isActive;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "No valid fields provided for update"
            });
        }

        // Update only a product belonging to this shop
        const updatedProduct = await Product.findOneAndUpdate(
            {
                _id: productId,
                shopId: shop._id
            },
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedProduct) {
            return res.status(404).json({
                message: "Product not found in your shop"
            });
        }

        return res.status(200).json({
            message: "Product updated successfully",
            product: updatedProduct
        });

    } catch (error) {
        console.error("Update Product Error:", error);

        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        return res.status(500).json({
            message: "Server error while updating product"
        });
    }
};

const deactivateProduct = async (req, res) => {
    try {
        const { productId } = req.params;

        // Find the shop owned by the logged-in shopkeeper
        const shop = await Shop.findOne({
            ownerId: req.user.userId
        });

        if (!shop) {
            return res.status(404).json({
                message: "Shop not found"
            });
        }

        // Find the product belonging to this shop
        const product = await Product.findOne({
            _id: productId,
            shopId: shop._id
        });

        if (!product) {
            return res.status(404).json({
                message: "Product not found in your shop"
            });
        }

        // Check whether the product is already inactive
        if (!product.isActive) {
            return res.status(400).json({
                message: "Product is already inactive"
            });
        }

        // Deactivate the product
        product.isActive = false;
        await product.save();

        return res.status(200).json({
            message: "Product deactivated successfully",
            product
        });

    } catch (error) {
        console.error("Deactivate Product Error:", error);

        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        return res.status(500).json({
            message: "Server error while deactivating product"
        });
    }
};

const searchProducts = async (req, res) => {
    try {
        const { query } = req.query;

        if (!query || !query.trim()) {
            return res.status(400).json({
                message: "Please provide a search query"
            });
        }

        // Normalize customer search query
        const normalizedQuery = normalizeSearchText(query);

        const queryWords = query
            .toLowerCase()
            .split(/[^a-z0-9]+/)
            .filter(Boolean);

        // Find active products with available stock
        const products = await Product.find({
            isActive: true,
            availableStock: { $gt: 0 }
        }).populate({
            path: "shopId",
            match: { isActive: true },
            select: "shopName address phone category openingTime closingTime"
        });

        // Match normalized product names
        const matchingProducts = products.filter((product) => {
            if (!product.shopId) return false;

            const normalizedProductName =
                normalizeSearchText(product.productName);

            const productWords = product.productName
                .toLowerCase()
                .split(/[^a-z0-9]+/)
                .filter(Boolean);

            const normalizedMatch =
                normalizedProductName.includes(normalizedQuery);

            const wordMatch = queryWords.every((word) =>
                productWords.some((productWord) =>
                    productWord.includes(word)
                )
            );

            return normalizedMatch || wordMatch;
        });

       const formattedProducts = matchingProducts.map((product) => ({
    productId: product._id,
    productName: product.productName,
    category: product.category,
    description: product.description,
    price: product.price,
    availableStock: product.availableStock,
    imageUrl: product.imageUrl,

    shop: {
        shopId: product.shopId._id,
        shopName: product.shopId.shopName,
        address: product.shopId.address,
        phone: product.shopId.phone,
        openingTime: product.shopId.openingTime,
        closingTime: product.shopId.closingTime
    }
}));

return res.status(200).json({
    message: "Products fetched successfully",
    count: formattedProducts.length,
    products: formattedProducts
});

    } catch (error) {
        console.error("Search Products Error:", error);

        return res.status(500).json({
            message: "Server error while searching products"
        });
    }
};



const recordOfflineSale = async (req, res) => {
    try {
        const { productId } = req.params;
        const quantity = Number(req.body.quantity);

        // Validate quantity
        if (!Number.isInteger(quantity) || quantity <= 0) {
            return res.status(400).json({
                message: "Quantity must be a positive integer"
            });
        }

        // Find the logged-in shopkeeper's active shop
        const shop = await Shop.findOne({
            ownerId: req.user.userId,
            isActive: true
        });

        if (!shop) {
            return res.status(404).json({
                message: "Active shop not found"
            });
        }

        // Check whether the product belongs to this shop
        const product = await Product.findOne({
            _id: productId,
            shopId: shop._id,
            isActive: true
        });

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        // Atomically record the offline sale
        const updatedProduct = await Product.findOneAndUpdate(
            {
                _id: productId,
                shopId: shop._id,
                isActive: true,
                availableStock: { $gte: quantity }
            },
            {
                $inc: {
                    totalStock: -quantity,
                    availableStock: -quantity
                }
            },
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!updatedProduct) {
            return res.status(409).json({
                message: "Insufficient available stock"
            });
        }

        return res.status(200).json({
            message: "Offline sale recorded successfully",
            product: updatedProduct
        });

    } catch (error) {
        console.error("Record Offline Sale Error:", error);

        return res.status(500).json({
            message: "Server error while recording offline sale"
        });
    }
};



module.exports = {
    addProduct,
    getMyProducts,
    updateProduct,
    deactivateProduct,
    searchProducts,
    recordOfflineSale
};
