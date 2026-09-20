
const express = require("express");
const Razorpay = require("razorpay");
const crypto = require("crypto");
const Booking = require("../models/Booking");

const router = express.Router();

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
});

router.post("/create-order", async (req, res) => {
    try {
        const {
            amount,
            bookingType,
            tableNumber,
            date,
            time,
            guests,
            foodItems,
            tableCharge,
            foodTotal
        } = req.body;

        const total = Number(amount);

        if (!total || total <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment amount"
            });
        }

        if (
            !bookingType ||
            !tableNumber ||
            !date ||
            !time ||
            !guests
        ) {
            return res.status(400).json({
                success: false,
                message: "Incomplete booking details"
            });
        }

        const existingPaidBooking = await Booking.findOne({
            tableNumber: tableNumber,
            date: date,
            time: time,
            paymentStatus: "Paid"
        });

        if (existingPaidBooking) {
            return res.status(409).json({
                success: false,
                message: "This table is already booked for the selected date and time."
            });
        }

        const order = await razorpay.orders.create({
            amount: Math.round(total * 100),
            currency: "INR",
            receipt: "SC" + Date.now(),
            notes: {
                bookingType: String(bookingType),
                tableNumber: String(tableNumber),
                date: String(date),
                time: String(time),
                guests: String(guests),
                tableCharge: String(Number(tableCharge) || 0),
                foodTotal: String(Number(foodTotal) || 0),
                foodItems: JSON.stringify(foodItems || [])
            }
        });

        res.status(201).json({
            success: true,
            order: order,
            keyId: process.env.RAZORPAY_KEY_ID
        });

    } catch (error) {
        console.error("Create order error:");
        console.error(error);

        const errorMessage =
            (error && error.error && error.error.description) ||
            (error && error.description) ||
            (error && error.message) ||
            JSON.stringify(error);

        res.status(500).json({
            success: false,
            message: errorMessage
        });
    }
});

router.post("/verify", async (req, res) => {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature
        } = req.body;

        if (
            !razorpay_order_id ||
            !razorpay_payment_id ||
            !razorpay_signature
        ) {
            return res.status(400).json({
                success: false,
                message: "Missing payment verification details"
            });
        }

        const generatedSignature = crypto
            .createHmac(
                "sha256",
                process.env.RAZORPAY_KEY_SECRET
            )
            .update(
                razorpay_order_id +
                "|" +
                razorpay_payment_id
            )
            .digest("hex");

        if (generatedSignature !== razorpay_signature) {
            return res.status(400).json({
                success: false,
                message: "Payment verification failed"
            });
        }

        const order = await razorpay.orders.fetch(
            razorpay_order_id
        );

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Razorpay order not found"
            });
        }

        const notes = order.notes || {};

        var bookingType = notes.bookingType || "";
        var tableNumber = notes.tableNumber || "";
        var date = notes.date || "";
        var time = notes.time || "";
        var guests = Number(notes.guests) || 0;
        var tableCharge = Number(notes.tableCharge) || 0;
        var foodTotal = Number(notes.foodTotal) || 0;

        var foodItems = [];

        try {
            foodItems = JSON.parse(
                notes.foodItems || "[]"
            );

            if (!Array.isArray(foodItems)) {
                foodItems = [];
            }
        } catch (error) {
            foodItems = [];
        }

        if (
            !bookingType ||
            !tableNumber ||
            !date ||
            !time ||
            !guests
        ) {
            return res.status(400).json({
                success: false,
                message: "Booking details missing from payment order"
            });
        }

        const existingPaidBooking = await Booking.findOne({
            tableNumber: tableNumber,
            date: date,
            time: time,
            paymentStatus: "Paid"
        });

        if (existingPaidBooking) {
            return res.status(409).json({
                success: false,
                message: "This table is already booked for the selected date and time."
            });
        }

        const booking = new Booking({
            bookingType: bookingType,
            tableNumber: tableNumber,
            date: date,
            time: time,
            guests: guests,
            foodItems: foodItems,
            tableCharge: tableCharge,
            foodTotal: foodTotal,
            totalAmount: Number(order.amount) / 100,
            razorpayOrderId: razorpay_order_id,
            paymentStatus: "Paid",
            paymentId: razorpay_payment_id,
            status: "Confirmed"
        });

        await booking.save();

        res.json({
            success: true,
            message: "Payment verified and booking confirmed successfully",
            bookingId: booking._id
        });

    } catch (error) {
        console.error("Verification error:");
        console.error(error);

        const errorMessage =
            (error && error.error && error.error.description) ||
            (error && error.description) ||
            (error && error.message) ||
            JSON.stringify(error);

        res.status(500).json({
            success: false,
            message: errorMessage
        });
    }
});

module.exports = router;

