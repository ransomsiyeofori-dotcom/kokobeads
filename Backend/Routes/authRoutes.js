const express = require("express");

const router = express.Router();

const {
    login,
    me,
    logout
} = require("../Controllers/authController");

const adminAuth = require("../Middleware/adminAuth");

const loginLimiter = require("express-rate-limit").rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many login attempts. Please try again later."
    }
});

// POST /api/auth/login
router.post("/login", loginLimiter, login);

// GET /api/auth/me
router.get("/me", adminAuth, me);

// POST /api/auth/logout
router.post("/logout", adminAuth, logout);

module.exports = router;
