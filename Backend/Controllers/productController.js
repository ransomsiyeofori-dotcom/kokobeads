const mongoose = require("mongoose");
const Product = require("../Models/Product");

// GET ALL ACTIVE PRODUCTS
exports.getProducts = async (req, res) => {
    try {
        const { category, search, sort } = req.query;

        const filter = {
            isActive: true
        };

        if (category) {
            filter.category = category;
        }

        if (search) {
            filter.$text = { $search: search };
        }

        let query = Product.find(filter);

        if (sort === "price-low") {
            query = query.sort({ price: 1 });
        } else if (sort === "price-high") {
            query = query.sort({ price: -1 });
        } else if (sort === "name") {
            query = query.sort({ name: 1 });
        } else {
            query = query.sort({ createdAt: -1 });
        }

        const products = await query.lean();

        res.status(200).json({
            success: true,
            count: products.length,
            products
        });
    } catch (error) {
        console.error("Get products error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to retrieve products."
        });
    }
};

// GET SINGLE ACTIVE PRODUCT
exports.getProductById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID."
            });
        }

        const product = await Product.findOne({
            _id: id,
            isActive: true
        }).lean();

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        res.status(200).json({
            success: true,
            product
        });
    } catch (error) {
        console.error("Get product error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to retrieve product."
        });
    }
};
