const mongoose = require("mongoose");

const contactSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },

    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        maxlength: 150
    },

    phone: {
        type: String,
        trim: true,
        default: "",
        maxlength: 25
    },

    subject: {
        type: String,
        required: true,
        trim: true,
        maxlength: 150
    },

    category: {
        type: String,
        enum: ["general", "order", "delivery", "product", "other"],
        default: "general"
    },

    message: {
        type: String,
        required: true,
        trim: true,
        maxlength: 3000
    },

    status: {
        type: String,
        enum: ["new", "read", "replied", "closed"],
        default: "new",
        index: true
    }
}, {
    timestamps: true
});

contactSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Contact", contactSchema);
