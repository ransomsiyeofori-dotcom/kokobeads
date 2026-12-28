const mongoose = require("mongoose");

async function connectDB() {
    const mongoURI = process.env.MONGODB_URI;

    if (!mongoURI) {
        console.error("MONGODB_URI is missing from the environment.");
        return false;
    }

    try {
        await mongoose.connect(mongoURI);

        console.log("KOKOBEADS MongoDB connected successfully.");

        return true;
    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        return false;
    }
}

module.exports = connectDB;
