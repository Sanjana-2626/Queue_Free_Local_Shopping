
const express = require("express");
const cors = require("cors");
require("dotenv").config();
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const shopRoutes = require("./routes/shopRoutes");
const productRoutes = require("./routes/productRoutes");
const reservationRoutes = require("./routes/reservationRoutes");
const startReservationExpiryJob =require("./jobs/reservationExpiryJob");
const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/shops", shopRoutes);
app.use("/api/products", productRoutes);
app.use("/api/reservations", reservationRoutes);
// Test API
app.get("/", (req, res) => {
    res.send("Queue-Free Local Shopping Backend is Running!");
});

// Server
const startServer = async () => {
    await connectDB();

    // Start automatic reservation expiry job
    startReservationExpiryJob();

    app.listen(process.env.PORT, () => {
        console.log(`Server running on port ${process.env.PORT}`);
    });
};

startServer();