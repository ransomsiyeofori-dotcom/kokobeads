const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Customer = require("../Models/Customer");

const COOKIE_NAME = "kokobeadsCustomerSession";

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 8 * 60 * 60 * 1000
};

function customerResponse(customer) {
    return {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        googleLinked: Boolean(customer.googleId),
        facebookLinked: Boolean(customer.facebookId),
        appleLinked: Boolean(customer.appleId)
    };
}

// CUSTOMER REGISTRATION
exports.register = async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required."
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();

        if (cleanName.length < 2 || cleanName.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Name must contain between 2 and 100 characters."
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address."
            });
        }

        if (password.length < 12 || password.length > 128) {
            return res.status(400).json({
                success: false,
                message: "Password must contain between 12 and 128 characters."
            });
        }

        if (
            phone !== undefined &&
            (typeof phone !== "string" || phone.trim().length > 25)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid phone number."
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                success: false,
                message: "Authentication service is not configured."
            });
        }

        const existingCustomer = await Customer.findOne({
            email: cleanEmail
        });

        if (existingCustomer) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const customer = await Customer.create({
            name: cleanName,
            email: cleanEmail,
            phone: typeof phone === "string" ? phone.trim() : "",
            password: hashedPassword
        });

        const token = jwt.sign(
            { id: customer._id.toString() },
            process.env.JWT_SECRET,
            { expiresIn: "8h" }
        );

        res.cookie(COOKIE_NAME, token, cookieOptions);

        return res.status(201).json({
            success: true,
            message: "Your KOKOBEADS account has been created successfully.",
            customer: customerResponse(customer)
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        console.error("Customer registration error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to create your account."
        });
    }
};

// CUSTOMER LOGIN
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

        const customer = await Customer.findOne({
            email: email.trim().toLowerCase(),
            isActive: true
        }).select("+password");

        if (!customer) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            customer.password
        );

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const token = jwt.sign(
            { id: customer._id.toString() },
            process.env.JWT_SECRET,
            { expiresIn: "8h" }
        );

        customer.lastLogin = new Date();
        await customer.save();

        res.cookie(COOKIE_NAME, token, cookieOptions);

        return res.status(200).json({
            success: true,
            message: "Welcome back to KOKOBEADS.",
            customer: customerResponse(customer)
        });

    } catch (error) {
        console.error("Customer login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to complete customer login."
        });
    }
};

// GET CURRENT CUSTOMER
exports.me = async (req, res) => {
    return res.status(200).json({
        success: true,
        customer: customerResponse(req.customer)
    });
};

// CUSTOMER LOGOUT
exports.logout = (req, res) => {
    res.clearCookie(COOKIE_NAME, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/"
    });

    return res.status(200).json({
        success: true,
        message: "You have been logged out successfully."
    });
};

// GOOGLE CUSTOMER LOGIN / REGISTRATION
exports.googleLogin = async (req, res) => {
    try {
        const { idToken } = req.body;

        if (typeof idToken !== "string" || !idToken.trim()) {
            return res.status(400).json({
                success: false,
                message: "Google authentication token is required."
            });
        }

        if (!process.env.GOOGLE_CLIENT_ID || !process.env.JWT_SECRET) {
            return res.status(500).json({
                success: false,
                message: "Google authentication is not configured."
            });
        }

        const { OAuth2Client } = require("google-auth-library");
        const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

        const ticket = await googleClient.verifyIdToken({
            idToken: idToken.trim(),
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();

        if (
            !payload ||
            !payload.sub ||
            !payload.email ||
            payload.email_verified !== true
        ) {
            return res.status(401).json({
                success: false,
                message: "Google could not verify your account."
            });
        }

        const googleId = payload.sub;
        const email = payload.email.trim().toLowerCase();
        const name = typeof payload.name === "string"
            ? payload.name.trim()
            : "";

        if (!name || name.length < 2 || name.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Your Google profile must contain a valid name."
            });
        }

        let customer = await Customer.findOne({ googleId });

        if (!customer) {
            const existingCustomer = await Customer.findOne({ email });

            if (existingCustomer) {
                return res.status(409).json({
                    success: false,
                    message: "An account with this email already exists. Sign in using your existing method before linking Google."
                });
            }

            customer = await Customer.create({
                name,
                email,
                googleId,
                lastLogin: new Date()
            });
        } else {
            if (customer.isActive !== true) {
                return res.status(403).json({
                    success: false,
                    message: "This customer account is unavailable."
                });
            }

            customer.lastLogin = new Date();
            await customer.save();
        }

        const token = jwt.sign(
            { id: customer._id.toString() },
            process.env.JWT_SECRET,
            { expiresIn: "8h" }
        );

        res.cookie(COOKIE_NAME, token, cookieOptions);

        return res.status(200).json({
            success: true,
            message: "You have successfully signed in with Google.",
            customer: customerResponse(customer)
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This Google account is already associated with another customer."
            });
        }

        console.error("Google customer authentication error:", error.message);

        return res.status(401).json({
            success: false,
            message: "Unable to authenticate with Google. Please try again."
        });
    }
};

// LINK GOOGLE ACCOUNT TO AN EXISTING CUSTOMER
exports.linkGoogleAccount = async (req, res) => {
    try {
        const { idToken } = req.body;

        if (typeof idToken !== "string" || !idToken.trim()) {
            return res.status(400).json({
                success: false,
                message: "Google authentication token is required."
            });
        }

        if (!process.env.GOOGLE_CLIENT_ID) {
            return res.status(500).json({
                success: false,
                message: "Google authentication is not configured."
            });
        }

        const { OAuth2Client } = require("google-auth-library");
        const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

        const ticket = await googleClient.verifyIdToken({
            idToken: idToken.trim(),
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();

        if (
            !payload ||
            !payload.sub ||
            !payload.email ||
            payload.email_verified !== true
        ) {
            return res.status(401).json({
                success: false,
                message: "Google could not verify this account."
            });
        }

        const googleEmail = payload.email.trim().toLowerCase();
        const googleId = payload.sub;

        if (googleEmail !== req.customer.email.toLowerCase()) {
            return res.status(403).json({
                success: false,
                message: "Please use a Google account with the same email address as your KOKOBEADS account."
            });
        }

        const existingGoogleAccount = await Customer.findOne({
            googleId,
            _id: { $ne: req.customer._id }
        });

        if (existingGoogleAccount) {
            return res.status(409).json({
                success: false,
                message: "This Google account is already linked to another customer."
            });
        }

        if (req.customer.googleId && req.customer.googleId !== googleId) {
            return res.status(409).json({
                success: false,
                message: "A different Google account is already linked to your account."
            });
        }

        req.customer.googleId = googleId;
        await req.customer.save();

        return res.status(200).json({
            success: true,
            message: "Your Google account has been linked successfully."
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This Google account is already linked to another customer."
            });
        }

        console.error("Google account linking error:", error.message);

        return res.status(401).json({
            success: false,
            message: "Unable to link your Google account. Please try again."
        });
    }
};
