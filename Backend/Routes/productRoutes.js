const express = require("express");

const router = express.Router();

const {
    getProducts,
    getProductById
} = require("../Controllers/productController");

const {
    getAdminProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    updateProductStatus
} = require("../Controllers/adminProductController");

const adminAuth = require("../Middleware/adminAuth");
const productUpload = require("../Middleware/productUpload");

// ADMIN ROUTES
router.get("/admin", adminAuth, getAdminProducts);

router.post(
    "/admin",
    adminAuth,
    productUpload.array("images", 5),
    createProduct
);

router.put(
    "/admin/:id",
    adminAuth,
    productUpload.array("images", 5),
    updateProduct
);

router.patch(
    "/admin/:id/status",
    adminAuth,
    updateProductStatus
);

router.delete(
    "/admin/:id",
    adminAuth,
    deleteProduct
);

// PUBLIC ROUTES
router.get("/", getProducts);

router.get("/:id", getProductById);

module.exports = router;
