
const Shop = require("../models/Shop");

// Register a new shop
const registerShop = async (req, res) => {
    try {
        const {
            shopName,
            phone,
            address,
            category,
            openingTime,
            closingTime
        } = req.body;

        // Validate required fields
        if (
            !shopName ||
            !phone ||
            !address ||
            !category ||
            !openingTime ||
            !closingTime
        ) {
            return res.status(400).json({
                message: "Please provide all shop details"
            });
        }

        // Check whether the logged-in user is already an owner
        const existingShop = await Shop.findOne({
            ownerId: req.user.userId
        });

        if (existingShop) {
            return res.status(409).json({
                message: "You have already registered a shop"
            });
        }

        // Create shop
        const newShop = await Shop.create({
            ownerId: req.user.userId,
            shopName,
            phone,
            address,
            category,
            openingTime,
            closingTime
        });

        return res.status(201).json({
            message: "Shop registered successfully",
            shop: newShop
        });

    } catch (error) {
        console.error("Shop Registration Error:", error);

        return res.status(500).json({
            message: "Server error during shop registration"
        });
    }
};

module.exports = { registerShop };
