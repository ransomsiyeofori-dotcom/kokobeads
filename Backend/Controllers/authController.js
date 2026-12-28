const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Admin = require("../Models/Admin");

const COOKIE_NAME = "kokobeadsAdminSession";

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 8 * 60 * 60 * 1000
};

// ADMIN LOGIN
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                success: false,
                message: "Authentication service is not configured."
            });
        }

        const admin = await Admin.findOne({
            email: email.trim().toLowerCase(),
            isActive: true
        }).select("+password");

        if (!admin) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            admin.password
        );

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const token = jwt.sign(
            { id: admin._id.toString() },
            process.env.JWT_SECRET,
            { expiresIn: "8h" }
        );

        admin.lastLogin = new Date();
        await admin.save();

        res.cookie(COOKIE_NAME, token, cookieOptions);

        return res.status(200).json({
            success: true,
            message: "Administrator login successful.",
            admin: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                role: admin.role
            }
        });
    } catch (error) {
        console.error("Admin login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to complete administrator login."
        });
    }
};

// GET CURRENT ADMIN
exports.me = async (req, res) => {
    res.status(200).json({
        success: true,
        admin: {
            id: req.admin._id,
            name: req.admin.name,
            email: req.admin.email,
            role: req.admin.role
        }
    });
};

// ADMIN LOGOUT
exports.logout = (req, res) => {
    res.clearCookie(COOKIE_NAME, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/"
    });

    res.status(200).json({
        success: true,
        message: "Administrator logged out successfully."
    });
};
