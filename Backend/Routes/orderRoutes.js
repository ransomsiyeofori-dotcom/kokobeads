const express = require("express");

const router = express.Router();

const customerAuth = require("../Middleware/customerAuth");

const {
    createOrder,
    getMyOrders,
    getMyOrder
} = require("../Controllers/orderController");

// All order routes require customer authentication.
router.use(customerAuth);

// Create a new order.
router.post("/", createOrder);

// Retrieve the authenticated customer's orders.
router.get("/my-orders", getMyOrders);

// Retrieve one order belonging to the authenticated customer.
router.get("/my-orders/:id", getMyOrder);

module.exports = router;
