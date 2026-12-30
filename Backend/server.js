require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const { rateLimit } = require("express-rate-limit");
const mongoose = require("mongoose");

const connectDB = require("./Config/database");

const productRoutes = require("./Routes/productRoutes");
const authRoutes = require("./Routes/authRoutes");
const customerAuthRoutes = require("./Routes/customerAuthRoutes");
const orderRoutes = require("./Routes/orderRoutes");
const contactRoutes = require("./Routes/contactRoutes");

const app = express();

const PORT = process.env.PORT || 5001;

app.use(helmet());

app.use(cors({
    origin: [
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://localhost:5501",
        "http://127.0.0.1:5501",
        "http://localhost:8158",
        "http://127.0.0.1:8158",
        "http://localhost:8160",
        "http://127.0.0.1:8160",
        "http://localhost:8161",
        "http://127.0.0.1:8161",
        "https://localhost",
        "https://ransomsiyeofori-dotcom.github.io"
    ],
    credentials: true
}));

app.use(express.json({ limit: "1mb" }));

app.use(express.urlencoded({
    extended: true,
    limit: "1mb"
}));

app.use(cookieParser());

// API RATE LIMITING
app.use("/api", rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 200,
    standardHeaders: "draft-8",
    legacyHeaders: false
}));

// API ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/customers", customerAuthRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/products", productRoutes);

// HEALTH CHECK
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        application: "KOKOBEADS",
        message: "KOKOBEADS API is running.",
        database: mongoose.connection.readyState === 1
            ? "connected"
            : "disconnected",
        timestamp: new Date().toISOString()
    });
});

// ROOT ROUTE
app.get("/", (req, res) => {
    res.json({
        application: "KOKOBEADS",
        message: "Welcome to the KOKOBEADS API."
    });
});

async function startServer() {
    const databaseConnected = await connectDB();

    if (!databaseConnected) {
        console.error("KOKOBEADS startup aborted: MongoDB connection is required.");
        process.exit(1);
    }

    app.listen(PORT, "0.0.0.0", () => {
        console.log("-----------------------------------");
        console.log("KOKOBEADS BACKEND RUNNING");
        console.log(`Port: ${PORT}`);
        console.log(`Health: http://localhost:${PORT}/api/health`);
        console.log("-----------------------------------");
    });
}

startServer();
