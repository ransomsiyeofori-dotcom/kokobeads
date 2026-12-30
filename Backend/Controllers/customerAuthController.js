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
            customer: customerResponse(customer),
            ...(req.get("X-Kokobeads-Client") === "android" ? { token } : {})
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
            customer: customerResponse(customer),
            ...(req.get("X-Kokobeads-Client") === "android" ? { token } : {})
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

// UPDATE CUSTOMER PROFILE
exports.updateProfile = async (req, res) => {
    try {
        const { name, phone } = req.body;

        if (typeof name !== "string" || typeof phone !== "string") {
            return res.status(400).json({
                success: false,
                message: "Name and phone number are required."
            });
        }

        const cleanName = name.trim();
        const cleanPhone = phone.trim();

        if (cleanName.length < 2 || cleanName.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Name must contain between 2 and 100 characters."
            });
        }

        if (cleanPhone.length > 25) {
            return res.status(400).json({
                success: false,
                message: "Phone number cannot exceed 25 characters."
            });
        }

        req.customer.name = cleanName;
        req.customer.phone = cleanPhone;

        await req.customer.save();

        return res.status(200).json({
            success: true,
            message: "Your profile has been updated successfully.",
            customer: customerResponse(req.customer)
        });

    } catch (error) {
        console.error("Customer profile update error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to update your profile."
        });
    }
};

// GET CUSTOMER ADDRESSES
exports.getAddresses = async (req, res) => {
    try {
        return res.status(200).json({
            success: true,
            addresses: req.customer.addresses || []
        });
    } catch (error) {
        console.error("Get addresses error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to retrieve your saved addresses."
        });
    }
};

// ADD CUSTOMER ADDRESS
exports.addAddress = async (req, res) => {
    try {
        const {
            fullName,
            phone,
            address,
            city,
            state,
            additionalInformation,
            isDefault
        } = req.body;

        const required = { fullName, phone, address, city, state };

        if (Object.values(required).some(value =>
            typeof value !== "string" || !value.trim()
        )) {
            return res.status(400).json({
                success: false,
                message: "Please complete all required address fields."
            });
        }

        if (
            (additionalInformation !== undefined &&
                typeof additionalInformation !== "string") ||
            (isDefault !== undefined && typeof isDefault !== "boolean")
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid additional address information."
            });
        }

        if (
            fullName.trim().length > 100 ||
            phone.trim().length > 25 ||
            address.trim().length > 300 ||
            city.trim().length > 100 ||
            state.trim().length > 100 ||
            (additionalInformation || "").length > 500
        ) {
            return res.status(400).json({
                success: false,
                message: "One or more address fields exceed the allowed length."
            });
        }

        if (!Array.isArray(req.customer.addresses)) {
            req.customer.addresses = [];
        }

        if (req.customer.addresses.length >= 10) {
            return res.status(400).json({
                success: false,
                message: "You can save a maximum of 10 addresses."
            });
        }

        const makeDefault = Boolean(isDefault) ||
            req.customer.addresses.length === 0;

        if (makeDefault) {
            req.customer.addresses.forEach(item => {
                item.isDefault = false;
            });
        }

        req.customer.addresses.push({
            fullName: fullName.trim(),
            phone: phone.trim(),
            address: address.trim(),
            city: city.trim(),
            state: state.trim(),
            additionalInformation: (additionalInformation || "").trim(),
            isDefault: makeDefault
        });

        await req.customer.save();

        return res.status(201).json({
            success: true,
            message: "Address saved successfully.",
            addresses: req.customer.addresses
        });

    } catch (error) {
        console.error("Add address error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to save your address."
        });
    }
};

// UPDATE CUSTOMER ADDRESS
exports.updateAddress = async (req, res) => {
    try {
        const addressItem = req.customer.addresses.id(req.params.addressId);

        if (!addressItem) {
            return res.status(404).json({
                success: false,
                message: "Address not found."
            });
        }

        const fields = [
            "fullName",
            "phone",
            "address",
            "city",
            "state",
            "additionalInformation"
        ];

        for (const field of fields) {
            if (req.body[field] !== undefined) {
                if (typeof req.body[field] !== "string") {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid address information."
                    });
                }

                addressItem[field] = req.body[field].trim();
            }
        }

        const requiredFields = ["fullName", "phone", "address", "city", "state"];

        if (requiredFields.some(field => !addressItem[field])) {
            return res.status(400).json({
                success: false,
                message: "Please complete all required address fields."
            });
        }

        if (
            addressItem.fullName.length > 100 ||
            addressItem.phone.length > 25 ||
            addressItem.address.length > 300 ||
            addressItem.city.length > 100 ||
            addressItem.state.length > 100 ||
            addressItem.additionalInformation.length > 500
        ) {
            return res.status(400).json({
                success: false,
                message: "One or more address fields exceed the allowed length."
            });
        }

        if (
            req.body.isDefault !== undefined &&
            typeof req.body.isDefault !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid default address setting."
            });
        }

        if (req.body.isDefault === true) {
            req.customer.addresses.forEach(item => {
                item.isDefault = item._id.equals(addressItem._id);
            });
        }

        await req.customer.save();

        return res.status(200).json({
            success: true,
            message: "Address updated successfully.",
            addresses: req.customer.addresses
        });

    } catch (error) {
        console.error("Update address error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to update your address."
        });
    }
};

// DELETE CUSTOMER ADDRESS
exports.deleteAddress = async (req, res) => {
    try {
        const addressItem = req.customer.addresses.id(req.params.addressId);

        if (!addressItem) {
            return res.status(404).json({
                success: false,
                message: "Address not found."
            });
        }

        const wasDefault = addressItem.isDefault;

        addressItem.deleteOne();

        if (wasDefault && req.customer.addresses.length > 0) {
            req.customer.addresses[0].isDefault = true;
        }

        await req.customer.save();

        return res.status(200).json({
            success: true,
            message: "Address deleted successfully.",
            addresses: req.customer.addresses
        });

    } catch (error) {
        console.error("Delete address error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to delete your address."
        });
    }
};

// SET DEFAULT CUSTOMER ADDRESS
exports.setDefaultAddress = async (req, res) => {
    try {
        const addressItem = req.customer.addresses.id(req.params.addressId);

        if (!addressItem) {
            return res.status(404).json({
                success: false,
                message: "Address not found."
            });
        }

        req.customer.addresses.forEach(item => {
            item.isDefault = item._id.equals(addressItem._id);
        });

        await req.customer.save();

        return res.status(200).json({
            success: true,
            message: "Default address updated successfully.",
            addresses: req.customer.addresses
        });

    } catch (error) {
        console.error("Set default address error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Unable to set your default address."
        });
    }
};
