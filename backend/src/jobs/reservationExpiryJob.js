
const cron = require("node-cron");
const mongoose = require("mongoose");

const Reservation = require("../models/Reservation");
const Product = require("../models/Product");

const processExpiredReservations = async () => {
    const now = new Date();

    try {
        // Find reservations that have passed their expiry time
        const expiredReservations = await Reservation.find({
            status: "RESERVED",
            expiresAt: { $lte: now }
        }).select("_id").lean();

        for (const item of expiredReservations) {
            const session = await mongoose.startSession();

            try {
                await session.withTransaction(async () => {

                    // Claim this reservation only if it is still eligible
                    const reservation =
                        await Reservation.findOneAndUpdate(
                            {
                                _id: item._id,
                                status: "RESERVED",
                                expiresAt: { $lte: now }
                            },
                            {
                                $set: { status: "EXPIRED" }
                            },
                            {
                                returnDocument: "after",
                                session
                            }
                        );

                    // Another process may already have handled it
                    if (!reservation) {
                        return;
                    }

                    // Release stock for every reserved item
                    for (const productItem of reservation.items) {

                        const result = await Product.updateOne(
                            {
                                _id: productItem.productId,
                                reservedStock: {
                                    $gte: productItem.quantity
                                }
                            },
                            {
                                $inc: {
                                    availableStock: productItem.quantity,
                                    reservedStock: -productItem.quantity
                                }
                            },
                            { session }
                        );

                        if (result.modifiedCount !== 1) {
                            throw new Error("STOCK_RELEASE_FAILED");
                        }
                    }

                    console.log(
                        `Reservation ${reservation.reservationCode} expired.`
                    );
                });

            } catch (error) {
                console.error(
                    `Expiry failed for reservation ${item._id}:`,
                    error.message
                );

            } finally {
                await session.endSession();
            }
        }

    } catch (error) {
        console.error("Reservation Expiry Job Error:", error);
    }
};

// Run the expiry check every minute
const startReservationExpiryJob = () => {
    cron.schedule(
        "* * * * *",
        processExpiredReservations,
        {
            timezone: "Asia/Kolkata"
        }
    );

    console.log("Reservation Expiry Job Started!");
};

module.exports = startReservationExpiryJob;
