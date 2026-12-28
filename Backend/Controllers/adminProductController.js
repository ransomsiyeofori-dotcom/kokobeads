const mongoose = require("mongoose");
const Product = require("../Models/Product");

const {
    uploadToCloudinary,
    deleteFromCloudinary
} = require("../Utils/uploadToCloudinary");

const ALLOWED_CATEGORIES = [
    "bracelets",
    "necklaces",
    "anklets",
    "waist-beads"
];

function parseArray(value) {
    if (!value) return [];

    if (Array.isArray(value)) {
        return value.map(item => String(item).trim()).filter(Boolean);
    }

    try {
        const parsed = JSON.parse(value);

        if (Array.isArray(parsed)) {
            return parsed.map(item => String(item).trim()).filter(Boolean);
        }
    } catch (error) {
        // Treat ordinary text as comma-separated values.
    }

    return String(value)
        .split(",")
        .map(item => item.trim())
        .filter(Boolean);
}

function parseBoolean(value) {
    return value === true || value === "true";
}

function validateProductData(body) {
    const name = String(body.name || "").trim();
    const description = String(body.description || "").trim();
    const category = String(body.category || "").trim();
    const price = Number(body.price);
    const stock = Number(body.stock);
    const isActive = parseBoolean(body.isActive);

    if (!name || name.length > 150) {
        throw new Error("Product name is required and must not exceed 150 characters.");
    }

    if (!description || description.length > 5000) {
        throw new Error("Product description is required and must not exceed 5000 characters.");
    }

    if (!ALLOWED_CATEGORIES.includes(category)) {
        throw new Error("Please select a valid product category.");
    }

    if (!Number.isFinite(price) || price < 0) {
        throw new Error("Please enter a valid product price.");
    }

    if (!Number.isInteger(stock) || stock < 0) {
        throw new Error("Stock must be a non-negative whole number.");
    }

    return {
        name,
        description,
        category,
        price,
        stock,
        colors: parseArray(body.colors),
        sizes: parseArray(body.sizes),
        isActive
    };
}

async function uploadImages(files) {
    const uploadedImages = [];

    try {
        for (const file of files || []) {
            const image = await uploadToCloudinary(file.buffer);
            uploadedImages.push(image);
        }

        return uploadedImages;
    } catch (error) {
        await Promise.allSettled(
            uploadedImages.map(image =>
                deleteFromCloudinary(image.publicId)
            )
        );

        throw error;
    }
}

// GET ALL PRODUCTS FOR ADMIN
exports.getAdminProducts = async (req, res) => {
    try {
        const products = await Product.find()
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            count: products.length,
            products
        });
    } catch (error) {
        console.error("Admin products error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve products."
        });
    }
};

// CREATE PRODUCT
exports.createProduct = async (req, res) => {
    let uploadedImages = [];

    try {
        const productData = validateProductData(req.body);

        uploadedImages = await uploadImages(req.files);

        if (productData.isActive && uploadedImages.length < 5) {
            await Promise.allSettled(
                uploadedImages.map(image =>
                    deleteFromCloudinary(image.publicId)
                )
            );

            return res.status(400).json({
                success: false,
                message: "A published product must have at least five images."
            });
        }

        const product = await Product.create({
            ...productData,
            images: uploadedImages
        });

        return res.status(201).json({
            success: true,
            message: "Product created successfully.",
            product
        });
    } catch (error) {
        if (uploadedImages.length) {
            await Promise.allSettled(
                uploadedImages.map(image =>
                    deleteFromCloudinary(image.publicId)
                )
            );
        }

        console.error("Create product error:", error.message);

        return res.status(400).json({
            success: false,
            message: error.message || "Unable to create product."
        });
    }
};

// UPDATE PRODUCT
exports.updateProduct = async (req, res) => {
    let uploadedImages = [];

    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID."
            });
        }

        const product = await Product.findById(id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        const productData = validateProductData(req.body);

        const oldImages = [...product.images];

        if (req.files && req.files.length > 0) {
            uploadedImages = await uploadImages(req.files);
            product.images = uploadedImages;
        }

        Object.assign(product, productData);

        if (product.isActive && product.images.length < 5) {
            if (uploadedImages.length) {
                await Promise.allSettled(
                    uploadedImages.map(image =>
                        deleteFromCloudinary(image.publicId)
                    )
                );
                uploadedImages = [];
            }

            return res.status(400).json({
                success: false,
                message: "A published product must have at least five images."
            });
        }

        await product.save();

        if (uploadedImages.length) {
            await Promise.allSettled(
                oldImages.map(image =>
                    deleteFromCloudinary(image.publicId)
                )
            );
        }

        return res.status(200).json({
            success: true,
            message: "Product updated successfully.",
            product
        });
    } catch (error) {
        if (uploadedImages.length) {
            await Promise.allSettled(
                uploadedImages.map(image =>
                    deleteFromCloudinary(image.publicId)
                )
            );
        }

        console.error("Update product error:", error.message);

        return res.status(400).json({
            success: false,
            message: error.message || "Unable to update product."
        });
    }
};

// DELETE PRODUCT
exports.deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID."
            });
        }

        const product = await Product.findByIdAndDelete(id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        await Promise.allSettled(
            product.images.map(image =>
                deleteFromCloudinary(image.publicId)
            )
        );

        return res.status(200).json({
            success: true,
            message: "Product deleted successfully."
        });
    } catch (error) {
        console.error("Delete product error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to delete product."
        });
    }
};

// PUBLISH OR UNPUBLISH PRODUCT
exports.updateProductStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID."
            });
        }

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "A valid publication status is required."
            });
        }

        const product = await Product.findById(id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        if (isActive && product.images.length < 5) {
            return res.status(400).json({
                success: false,
                message: "Upload at least five product images before publishing."
            });
        }

        product.isActive = isActive;

        await product.save();

        return res.status(200).json({
            success: true,
            message: isActive
                ? "Product published successfully."
                : "Product unpublished successfully.",
            product
        });

    } catch (error) {
        console.error("Product status error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to update product status."
        });
    }
};
