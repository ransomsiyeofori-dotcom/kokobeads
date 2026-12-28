require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const connectDB = require("../Config/database");
const Admin = require("../Models/Admin");

async function createAdmin() {
    try {
        const name = process.env.ADMIN_NAME?.trim();
        const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
        const password = process.env.ADMIN_PASSWORD;

        if (!name || !email || !password) {
            throw new Error(
                "ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD are required."
            );
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error("A valid administrator email is required.");
        }

        if (password.length < 12) {
            throw new Error("Administrator password must contain at least 12 characters.");
        }

        const connected = await connectDB();

        if (!connected) {
            throw new Error("Database connection failed.");
        }

        const existingAdmin = await Admin.countDocuments();

        if (existingAdmin > 0) {
            console.log("An administrator already exists. Setup stopped.");
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        await Admin.create({
            name,
            email,
            password: hashedPassword,
            role: "admin",
            isActive: true
        });

        console.log("-----------------------------------");
        console.log("KOKOBEADS ADMIN CREATED SUCCESSFULLY");
        console.log(`Administrator: ${email}`);
        console.log("Password: securely hashed");
        console.log("-----------------------------------");

    } catch (error) {
        console.error("Administrator setup failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

createAdmin();
