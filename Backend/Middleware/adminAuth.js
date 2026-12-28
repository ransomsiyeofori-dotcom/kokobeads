const jwt = require("jsonwebtoken");
const Admin = require("../Models/Admin");

module.exports = async function adminAuth(req, res, next) {
    try {
        const token = req.cookies?.kokobeadsAdminSession;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Administrator authentication required."
            });
        }

        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is missing.");
            return res.status(500).json({
                success: false,
                message: "Authentication service is not configured."
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const admin = await Admin.findOne({
            _id: decoded.id,
            isActive: true
        });

        if (!admin) {
            return res.status(401).json({
                success: false,
                message: "Administrator account is unavailable."
            });
        }

        req.admin = admin;

        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired administrator session."
        });
    }
};
