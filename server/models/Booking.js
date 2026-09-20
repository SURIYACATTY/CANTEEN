const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
    {
        bookingType: {
            type: String,
            enum: ["Normal", "Premium"],
            required: true
        },

        tableNumber: {
            type: String,
            required: true
        },

        date: {
            type: String,
            required: true
        },

        time: {
            type: String,
            required: true
        },

        guests: {
            type: Number,
            required: true
        },

        foodItems: {
            type: Array,
            default: []
        },

        tableCharge: {
            type: Number,
            required: true
        },

        foodTotal: {
            type: Number,
            default: 0
        },

        totalAmount: {
            type: Number,
            required: true
        },

        status: {
            type: String,
            default: "Pending"
        },

        paymentStatus: {
            type: String,
            default: "Pending"
        },

        paymentId: {
            type: String,
            default: ""
        },

        razorpayOrderId: {
            type: String,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Booking", bookingSchema);