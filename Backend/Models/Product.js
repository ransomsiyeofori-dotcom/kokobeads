const mongoose = require("mongoose");

const productImageSchema = new mongoose.Schema({
    url: {
        type: String,
        required: true,
        trim: true
    },
    publicId: {
        type: String,
        trim: true,
        default: ""
    },
    alt: {
        type: String,
        trim: true,
        default: ""
    }
}, { _id: false });

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 150
    },

    description: {
        type: String,
        required: true,
        trim: true,
        maxlength: 5000
    },

    price: {
        type: Number,
        required: true,
        min: 0
    },

    category: {
        type: String,
        required: true,
        enum: [
            "bracelets",
            "necklaces",
            "anklets",
            "waist-beads"
        ]
    },

    images: {
        type: [productImageSchema],
        default: [],
        validate: {
            validator: function(images) {
                return images.length <= 5 &&
                    (this.isActive === false || images.length >= 1);
            },
            message: "Published products must have at least one image, with a maximum of five."
        }
    },

    colors: {
        type: [String],
        default: []
    },

    sizes: {
        type: [String],
        default: []
    },

    stock: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
        validate: {
            validator: Number.isInteger,
            message: "Stock must be a whole number."
        }
    },

    isActive: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ name: "text", description: "text" });

module.exports = mongoose.model("Product", productSchema);
