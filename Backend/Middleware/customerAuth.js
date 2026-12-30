const jwt = require("jsonwebtoken");
const Customer = require("../Models/Customer");

module.exports = async function customerAuth(req, res, next) {
    try {
        const authorization = req.headers.authorization || "";

        const bearerToken = authorization.startsWith("Bearer ")
            ? authorization.slice(7).trim()
            : null;

        const token = bearerToken || req.cookies?.kokobeadsCustomerSession;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Customer authentication required."
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                success: false,
                message: "Authentication service is not configured."
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const customer = await Customer.findOne({
            _id: decoded.id,
            isActive: true
        });

        if (!customer) {
            return res.status(401).json({
                success: false,
                message: "Customer account is unavailable."
            });
        }

        req.customer = customer;
        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired customer session."
        });
    }
};
