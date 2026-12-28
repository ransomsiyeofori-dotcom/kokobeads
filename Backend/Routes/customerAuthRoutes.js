const express = require("express");
const router = express.Router();

const {
    register,
    login,
    googleLogin,
    me,
    logout
} = require("../Controllers/customerAuthController");

const customerAuth = require("../Middleware/customerAuth");

const rateLimit = require("express-rate-limit").rateLimit;

const registrationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many registration attempts. Please try again later."
    }
});

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many login attempts. Please try again later."
    }
});

// CUSTOMER REGISTRATION
router.post("/register", registrationLimiter, register);

// CUSTOMER EMAIL LOGIN
router.post("/login", loginLimiter, login);

// GOOGLE LOGIN / REGISTRATION
router.post("/google", loginLimiter, googleLogin);
router.post("/link/google", loginLimiter, customerAuth, require("../Controllers/customerAuthController").linkGoogleAccount);

// CURRENT CUSTOMER
router.get("/me", customerAuth, me);

// CUSTOMER LOGOUT
router.post("/logout", customerAuth, logout);

module.exports = router;
