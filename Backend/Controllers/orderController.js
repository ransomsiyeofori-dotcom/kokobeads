const mongoose = require("mongoose");
const crypto = require("crypto");

const Order = require("../Models/Order");
const Product = require("../Models/Product");

// CREATE CUSTOMER ORDER
exports.createOrder = async (req, res) => {
    try {
        const { items, deliveryAddress } = req.body;

        if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
            return res.status(400).json({
                success: false,
                message: "Your shopping bag is empty or contains too many items."
            });
        }

        const requiredFields = [
            "fullName",
            "phone",
            "email",
            "address",
            "city",
            "state"
        ];

        if (
            !deliveryAddress ||
            requiredFields.some(field =>
                typeof deliveryAddress[field] !== "string" ||
                !deliveryAddress[field].trim()
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required delivery information."
            });
        }

        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(deliveryAddress.email.trim()) ||
            deliveryAddress.fullName.trim().length > 100 ||
            deliveryAddress.phone.trim().length > 25 ||
            deliveryAddress.email.trim().length > 150 ||
            deliveryAddress.address.trim().length > 300 ||
            deliveryAddress.city.trim().length > 100 ||
            deliveryAddress.state.trim().length > 100 ||
            (deliveryAddress.additionalInformation || "").length > 500
        ) {
            return res.status(400).json({
                success: false,
                message: "Please check your delivery information."
            });
        }

        const requestedQuantities = new Map();

        for (const item of items) {
            if (
                !mongoose.isValidObjectId(item.productId) ||
                !Number.isInteger(item.quantity) ||
                item.quantity < 1 ||
                item.quantity > 99 ||
                typeof (item.color || "") !== "string" ||
                typeof (item.size || "") !== "string"
            ) {
                return res.status(400).json({
                    success: false,
                    message: "One or more shopping bag items are invalid."
                });
            }

            if (
                (item.color || "").length > 60 ||
                (item.size || "").length > 60
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid product selection."
                });
            }

            const id = item.productId.toString();

            requestedQuantities.set(
                id,
                (requestedQuantities.get(id) || 0) + item.quantity
            );
        }

        const productIds = [...requestedQuantities.keys()];

        const products = await Product.find({
            _id: { $in: productIds },
            isActive: true
        }).lean();

        if (products.length !== productIds.length) {
            return res.status(400).json({
                success: false,
                message: "One or more products are no longer available."
            });
        }

        const productMap = new Map(
            products.map(product => [product._id.toString(), product])
        );

        const orderItems = [];

        for (const item of items) {
            const product = productMap.get(item.productId.toString());

            if (item.quantity > product.stock) {
                return res.status(400).json({
                    success: false,
                    message: `${product.name} does not have enough stock.`
                });
            }

            const color = (item.color || "").trim();
            const size = (item.size || "").trim();

            if (color && !product.colors.includes(color)) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid colour selection for ${product.name}.`
                });
            }

            if (size && !product.sizes.includes(size)) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid size selection for ${product.name}.`
                });
            }

            orderItems.push({
                product: product._id,
                name: product.name,
                image: product.images?.[0]?.url || "",
                price: product.price,
                quantity: item.quantity,
                color,
                size
            });
        }

        for (const [id, quantity] of requestedQuantities) {
            const product = productMap.get(id);

            if (quantity > product.stock) {
                return res.status(400).json({
                    success: false,
                    message: `Insufficient stock for ${product.name}.`
                });
            }
        }

        const subtotal = orderItems.reduce(
            (total, item) => total + item.price * item.quantity,
            0
        );

        // Delivery pricing will be configured separately.
        const deliveryFee = 0;

        const order = await Order.create({
            orderNumber: `KKB-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
            customer: req.customer._id,
            items: orderItems,
            deliveryAddress: {
                fullName: deliveryAddress.fullName.trim(),
                phone: deliveryAddress.phone.trim(),
                email: deliveryAddress.email.trim().toLowerCase(),
                address: deliveryAddress.address.trim(),
                city: deliveryAddress.city.trim(),
                state: deliveryAddress.state.trim(),
                additionalInformation:
                    (deliveryAddress.additionalInformation || "").trim()
            },
            subtotal,
            deliveryFee,
            total: subtotal + deliveryFee,
            paymentMethod: "paystack"
        });

        return res.status(201).json({
            success: true,
            message: "Your order has been created successfully.",
            order: {
                id: order._id,
                orderNumber: order.orderNumber,
                subtotal: order.subtotal,
                deliveryFee: order.deliveryFee,
                total: order.total,
                paymentStatus: order.paymentStatus,
                orderStatus: order.orderStatus
            }
        });

    } catch (error) {
        console.error("Create order error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create your order at this time."
        });
    }
};


// CUSTOMER ORDER HISTORY
exports.getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({
            customer: req.customer._id
        })
            .sort({ createdAt: -1 })
            .select("-__v");

        return res.status(200).json({
            success: true,
            count: orders.length,
            orders
        });

    } catch (error) {
        console.error("Customer order history error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve your orders."
        });
    }
};


// GET ONE CUSTOMER ORDER
exports.getMyOrder = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order reference."
            });
        }

        const order = await Order.findOne({
            _id: req.params.id,
            customer: req.customer._id
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        return res.status(200).json({
            success: true,
            order
        });

    } catch (error) {
        console.error("Customer order lookup error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve this order."
        });
    }
};
