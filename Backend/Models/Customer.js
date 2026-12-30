const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 100
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        maxlength: 150,
        match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },

    phone: {
        type: String,
        trim: true,
        maxlength: 25,
        default: ""
    },

    password: {
        type: String,
        required: function () {
            return !this.googleId && !this.facebookId && !this.appleId;
        },
        select: false
    },

    googleId: {
        type: String,
        trim: true,
        sparse: true,
        unique: true
    },

    facebookId: {
        type: String,
        trim: true,
        sparse: true,
        unique: true
    },

    appleId: {
        type: String,
        trim: true,
        sparse: true,
        unique: true
    },

    isActive: {
        type: Boolean,
        default: true
    },

    lastLogin: {
        type: Date,
        default: null
    },

    addresses: [{
        fullName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },
        phone: {
            type: String,
            required: true,
            trim: true,
            maxlength: 25
        },
        address: {
            type: String,
            required: true,
            trim: true,
            maxlength: 300
        },
        city: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },
        state: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },
        additionalInformation: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },
        isDefault: {
            type: Boolean,
            default: false
        }
    }]
}, {
    timestamps: true
});


module.exports = mongoose.model("Customer", customerSchema);
