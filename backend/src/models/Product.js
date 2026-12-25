
const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        shopId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Shop",
            required: true
        },

        productName: {
            type: String,
            required: true,
            trim: true
        },

        category: {
            type: String,
            required: true
        },

        description: {
            type: String,
            trim: true
        },

        price: {
            type: Number,
            required: true,
            min: 0
        },

        totalStock: {
            type: Number,
            required: true,
            min: 0
        },

        availableStock: {
            type: Number,
            required: true,
            min: 0
        },

        reservedStock: {
            type: Number,
            default: 0,
            min: 0
        },

        imageUrl: {
            type: String,
            default: ""
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Product", productSchema);
