
const mongoose = require("mongoose");
const crypto = require("crypto");
const Reservation = require("../models/Reservation");
const Product = require("../models/Product");
const Shop = require("../models/Shop");
const QRCode = require("qrcode");


const createReservation = async (req, res) => {
    try {
        const { shopId, items } = req.body;

        // 1. Validate request data
        if (!shopId || !mongoose.Types.ObjectId.isValid(shopId)) {
            return res.status(400).json({
                message: "Please provide a valid shop ID"
            });
        }

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                message: "Please select at least one product"
            });
        }

        // 2. Validate individual items
        for (const item of items) {
            if (
                !item.productId ||
                !mongoose.Types.ObjectId.isValid(item.productId) ||
                !Number.isInteger(item.quantity) ||
                item.quantity <= 0
            ) {
                return res.status(400).json({
                    message: "Invalid product ID or quantity"
                });
            }
        }

        // 3. Find the shop
        const shop = await Shop.findById(shopId);

        if (!shop || !shop.isActive) {
            return res.status(404).json({
                message: "Shop not found or currently inactive"
            });
        }

        // 4. Get current Indian date and time
        const timeZone = "Asia/Kolkata";
        const now = new Date();

        const dateParts = new Intl.DateTimeFormat("en-CA", {
            timeZone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).formatToParts(now);

        const getPart = (type) =>
            dateParts.find(part => part.type === type).value;

        const localDate =
            `${getPart("year")}-${getPart("month")}-${getPart("day")}`;

        const timeParts = new Intl.DateTimeFormat("en-GB", {
            timeZone,
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23"
        }).formatToParts(now);

        const currentHour = Number(
            timeParts.find(part => part.type === "hour").value
        );

        const currentMinute = Number(
            timeParts.find(part => part.type === "minute").value
        );

        const currentTimeInMinutes =
            currentHour * 60 + currentMinute;

        // Convert shop timings into minutes
        const [openHour, openMinute] =
            shop.openingTime.split(":").map(Number);

        const [closeHour, closeMinute] =
            shop.closingTime.split(":").map(Number);

        const openingTimeInMinutes =
            openHour * 60 + openMinute;

        const closingTimeInMinutes =
            closeHour * 60 + closeMinute;

        // Check whether the shop is currently open
        if (
            currentTimeInMinutes < openingTimeInMinutes ||
            currentTimeInMinutes >= closingTimeInMinutes
        ) {
            return res.status(400).json({
                message: "Shop is currently closed"
            });
        }

        // Check minimum 30-minute pickup window
        const remainingMinutes =
            closingTimeInMinutes - currentTimeInMinutes;

        if (remainingMinutes < 30) {
            return res.status(400).json({
                message:
                    "Reservations are not allowed within 30 minutes of shop closing"
            });
        }

        // Calculate reservation expiry
        const normalExpiry = new Date(
            now.getTime() + 5 * 60 * 60 * 1000
        );

        // Build today's shop closing timestamp in India time
        const shopClosingTime = new Date(
            `${localDate}T${shop.closingTime}:00+05:30`
        );

        // Choose the earlier expiry
        const expiresAt = new Date(
            Math.min(
                normalExpiry.getTime(),
                shopClosingTime.getTime()
            )
        );

        // 5. Combine duplicate product IDs
        const productQuantities = new Map();

        for (const item of items) {
            const id = item.productId.toString();

            productQuantities.set(
                id,
                (productQuantities.get(id) || 0) + item.quantity
            );
        }

        // Extract unique product IDs
        const productIds = [...productQuantities.keys()];

        // 6. Generate reservation identifiers
        const reservationCode =
            "RSV-" +
            crypto.randomBytes(4).toString("hex").toUpperCase();

        const qrToken = crypto.randomBytes(32).toString("hex");

        // 7. Start MongoDB transaction
        const session = await mongoose.startSession();

        let createdReservation;

        try {
            await session.withTransaction(async () => {

                // Fetch products inside the transaction
                const products = await Product.find({
                    _id: { $in: productIds },
                    shopId: shopId,
                    isActive: true
                }).session(session);

                if (products.length !== productIds.length) {
                    throw new Error("INVALID_PRODUCTS");
                }

                // Prepare reservation item snapshots
                const reservationItems = products.map(product => ({
                    productId: product._id,
                    productName: product.productName,
                    quantity: productQuantities.get(
                        product._id.toString()
                    ),
                    unitPrice: product.price
                }));

                // Deduct stock atomically
                for (const product of products) {

                    const requestedQuantity =
                        productQuantities.get(
                            product._id.toString()
                        );

                    const result = await Product.updateOne(
                        {
                            _id: product._id,
                            shopId: shopId,
                            isActive: true,
                            availableStock: {
                                $gte: requestedQuantity
                            }
                        },
                        {
                            $inc: {
                                availableStock: -requestedQuantity,
                                reservedStock: requestedQuantity
                            }
                        },
                        { session }
                    );

                    if (result.modifiedCount !== 1) {
                        throw new Error("INSUFFICIENT_STOCK");
                    }
                }

                // Create reservation document
                const reservation = new Reservation({
                    reservationCode,
                    customerId: req.user.userId,
                    shopId,
                    items: reservationItems,
                    qrToken,
                    expiresAt
                });

                await reservation.save({ session });

                createdReservation = reservation;
            });

        } finally {
            await session.endSession();
        }

        // 8. Generate QR image from saved reservation token
        const qrCode = await QRCode.toDataURL(
            createdReservation.qrToken,
            {
                errorCorrectionLevel: "M",
                width: 250
            }
        );

        // 9. Send successful response
        return res.status(201).json({
            message: "Reservation created successfully",
            reservation: {
                reservationCode:
                    createdReservation.reservationCode,
                shopId: createdReservation.shopId,
                items: createdReservation.items,
                status: createdReservation.status,
                expiresAt: createdReservation.expiresAt,
                qrCode
            }
        });

    } catch (error) {
        console.error("Create Reservation Error:", error);

        if (error.message === "INSUFFICIENT_STOCK") {
            return res.status(409).json({
                message:
                    "Stock is no longer available. Please try again."
            });
        }

        if (error.message === "INVALID_PRODUCTS") {
            return res.status(400).json({
                message:
                    "One or more products are invalid or unavailable"
            });
        }

        return res.status(500).json({
            message: "Server error while creating reservation"
        });
    }
};


const cancelReservation = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { reservationId } = req.params;

        // 1. Validate reservation ID
        if (!mongoose.Types.ObjectId.isValid(reservationId)) {
            return res.status(400).json({
                message: "Invalid reservation ID"
            });
        }

        let updatedReservation;
        let finalStatus;

        // 2. Start transaction
        await session.withTransaction(async () => {

            // Find reservation belonging to this customer
            const reservation = await Reservation.findOne({
                _id: reservationId,
                customerId: req.user.userId
            }).session(session);

            if (!reservation) {
                throw new Error("RESERVATION_NOT_FOUND");
            }

            // Check reservation status
            if (reservation.status !== "RESERVED") {
                throw new Error("RESERVATION_NOT_ACTIVE");
            }

            // Decide whether it is cancelled or already expired
            const isExpired =
                reservation.expiresAt <= new Date();

            finalStatus = isExpired ? "EXPIRED" : "CANCELLED";

            // 3. Release reserved stock
            for (const item of reservation.items) {

                const result = await Product.updateOne(
                    {
                        _id: item.productId,
                        reservedStock: { $gte: item.quantity }
                    },
                    {
                        $inc: {
                            availableStock: item.quantity,
                            reservedStock: -item.quantity
                        }
                    },
                    { session }
                );

                if (result.modifiedCount !== 1) {
                    throw new Error("STOCK_RELEASE_FAILED");
                }
            }

            // 4. Update reservation status
            reservation.status = finalStatus;

            if (finalStatus === "CANCELLED") {
                reservation.cancelledAt = new Date();
            }

            await reservation.save({ session });

            updatedReservation = reservation;
        });

        // 5. Send response
        return res.status(200).json({
            message: finalStatus === "CANCELLED"
                ? "Reservation cancelled successfully"
                : "Reservation had expired. Reserved stock released.",
            reservation: {
                reservationCode:
                    updatedReservation.reservationCode,
                status: updatedReservation.status,
                items: updatedReservation.items,
                cancelledAt: updatedReservation.cancelledAt
            }
        });

    } catch (error) {
        console.error("Cancel Reservation Error:", error);

        if (error.message === "RESERVATION_NOT_FOUND") {
            return res.status(404).json({
                message: "Reservation not found"
            });
        }

        if (error.message === "RESERVATION_NOT_ACTIVE") {
            return res.status(400).json({
                message: "This reservation is no longer active"
            });
        }

        if (error.message === "STOCK_RELEASE_FAILED") {
            return res.status(409).json({
                message: "Unable to release reserved stock"
            });
        }

        return res.status(500).json({
            message: "Server error while cancelling reservation"
        });

    } finally {
        await session.endSession();
    }
};


// Get all reservations of logged-in customer
const getMyReservations = async (req, res) => {
    try {
        const reservations = await Reservation.find({
            customerId: req.user.userId
        })
            .populate("shopId", "shopName address")
            .sort({ createdAt: -1 })
            .lean();

        const formattedReservations = reservations.map((reservation) => {
            const totalAmount = reservation.items.reduce(
                (total, item) => total + item.quantity * item.unitPrice,
                0
            );

            return {
                reservationId: reservation._id,
                reservationCode: reservation.reservationCode,
                shop: reservation.shopId,
                items: reservation.items,
                totalAmount,
                status: reservation.status,
                expiresAt: reservation.expiresAt,
                collectedAt: reservation.collectedAt,
                cancelledAt: reservation.cancelledAt,
                createdAt: reservation.createdAt
            };
        });

        return res.status(200).json({
            count: formattedReservations.length,
            reservations: formattedReservations
        });

    } catch (error) {
        console.error("Get My Reservations Error:", error);

        return res.status(500).json({
            message: "Server error while fetching reservations"
        });
    }
};



// Verify reservation QR code (Shopkeeper)
const verifyReservationQR = async (req, res) => {
    try {
        const { qrToken } = req.body;

        // 1. Validate QR token
        if (!qrToken || typeof qrToken !== "string") {
            return res.status(400).json({
                message: "Please provide a valid QR token"
            });
        }

        // 2. Find reservation using QR token
        const reservation = await Reservation.findOne({
            qrToken
        }).populate("shopId", "shopName ownerId");

        if (!reservation) {
            return res.status(404).json({
                message: "Invalid QR code or reservation not found"
            });
        }

        // 3. Verify shopkeeper owns this shop
        if (
            !reservation.shopId ||
            reservation.shopId.ownerId.toString() !==
                req.user.userId.toString()
        ) {
            return res.status(403).json({
                message: "This reservation does not belong to your shop"
            });
        }

        // 4. Check reservation status
        if (reservation.status !== "RESERVED") {
            return res.status(409).json({
                message: `Reservation is already ${reservation.status}`
            });
        }

        // 5. Check reservation expiry
        if (reservation.expiresAt <= new Date()) {
            return res.status(410).json({
                message: "This reservation has expired"
            });
        }

        // 6. Calculate total amount
        const totalAmount = reservation.items.reduce(
            (total, item) =>
                total + item.quantity * item.unitPrice,
            0
        );

        // 7. Return verified reservation details
        return res.status(200).json({
            message: "QR code verified successfully",
            reservation: {
                reservationId: reservation._id,
                reservationCode: reservation.reservationCode,
                shopName: reservation.shopId.shopName,
                items: reservation.items,
                totalAmount,
                status: reservation.status,
                expiresAt: reservation.expiresAt
            }
        });

    } catch (error) {
        console.error("Verify Reservation QR Error:", error);

        return res.status(500).json({
            message: "Server error while verifying QR code"
        });
    }
};


const confirmCollection = async (req, res) => {
    let session;

    try {
        const { reservationId } = req.params;

        // 1. Validate reservation ID
        if (!mongoose.Types.ObjectId.isValid(reservationId)) {
            return res.status(400).json({
                message: "Invalid reservation ID"
            });
        }

        // 2. Find reservation
        const reservation = await Reservation.findById(
            reservationId
        ).populate("shopId", "shopName ownerId");

        if (!reservation) {
            return res.status(404).json({
                message: "Reservation not found"
            });
        }

        // 3. Verify shopkeeper ownership
        if (
            !reservation.shopId ||
            reservation.shopId.ownerId.toString() !==
                req.user.userId.toString()
        ) {
            return res.status(403).json({
                message: "You are not authorized to collect this reservation"
            });
        }

        // 4. Check reservation status
        if (reservation.status !== "RESERVED") {
            return res.status(409).json({
                message: `Reservation is already ${reservation.status}`
            });
        }

        // 5. Check expiry
        if (reservation.expiresAt <= new Date()) {
            return res.status(410).json({
                message: "This reservation has expired"
            });
        }

        // 6. Start MongoDB transaction
        session = await mongoose.startSession();

        const collectedAt = new Date();

        await session.withTransaction(async () => {

            // Update reservation status atomically
            const updatedReservation =
                await Reservation.findOneAndUpdate(
                    {
                        _id: reservationId,
                        status: "RESERVED",
                        expiresAt: { $gt: collectedAt }
                    },
                    {
                        $set: {
                            status: "COLLECTED",
                            collectedAt
                        }
                    },
                    {
                        returnDocument: "after",
                        session
                    }
                );

            if (!updatedReservation) {
                throw new Error("RESERVATION_NOT_COLLECTABLE");
            }

            // 7. Update stock for each collected product
            for (const item of updatedReservation.items) {

                const result = await Product.updateOne(
                    {
                        _id: item.productId,
                        reservedStock: {
                            $gte: item.quantity
                        },
                        totalStock: {
                            $gte: item.quantity
                        }
                    },
                    {
                        $inc: {
                            reservedStock: -item.quantity,
                            totalStock: -item.quantity
                        }
                    },
                    { session }
                );

                if (result.modifiedCount !== 1) {
                    throw new Error("STOCK_UPDATE_FAILED");
                }
            }
        });

        // 8. Send success response
        return res.status(200).json({
            message: "Products collected successfully",
            reservation: {
                reservationId: reservation._id,
                reservationCode: reservation.reservationCode,
                status: "COLLECTED",
                collectedAt
            }
        });

    } catch (error) {
        console.error("Confirm Collection Error:", error);

        if (error.message === "RESERVATION_NOT_COLLECTABLE") {
            return res.status(409).json({
                message: "Reservation is no longer valid for collection"
            });
        }

        if (error.message === "STOCK_UPDATE_FAILED") {
            return res.status(409).json({
                message: "Stock update failed. Collection was not completed."
            });
        }

        return res.status(500).json({
            message: "Server error while confirming collection"
        });

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};


const getShopReservations = async (req, res) => {
    try {
        // 1. Find the logged-in shopkeeper's shop
        const shop = await Shop.findOne({
            ownerId: req.user.userId,
            isActive: true
        });

        if (!shop) {
            return res.status(404).json({
                message: "Active shop not found"
            });
        }

        // 2. Fetch reservations belonging to this shop
        const reservations = await Reservation.find({
            shopId: shop._id
        })
            .populate("customerId", "name phone")
            .sort({ createdAt: -1 })
            .lean();

        // 3. Format reservation details
        const formattedReservations = reservations.map(
            (reservation) => {

                const totalAmount = reservation.items.reduce(
                    (total, item) =>
                        total + item.quantity * item.unitPrice,
                    0
                );

                return {
                    reservationId: reservation._id,
                    reservationCode: reservation.reservationCode,
                    customer: reservation.customerId,
                    items: reservation.items,
                    totalAmount,
                    status: reservation.status,
                    expiresAt: reservation.expiresAt,
                    collectedAt: reservation.collectedAt,
                    cancelledAt: reservation.cancelledAt,
                    createdAt: reservation.createdAt
                };
            }
        );

        // 4. Send response
        return res.status(200).json({
            shopName: shop.shopName,
            count: formattedReservations.length,
            reservations: formattedReservations
        });

    } catch (error) {
        console.error("Get Shop Reservations Error:", error);

        return res.status(500).json({
            message: "Server error while fetching shop reservations"
        });
    }
};


module.exports = { createReservation, cancelReservation, getMyReservations, verifyReservationQR, confirmCollection, getShopReservations };
