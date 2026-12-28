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
    }
}, {
    timestamps: true
});


module.exports = mongoose.model("Customer", customerSchema);
