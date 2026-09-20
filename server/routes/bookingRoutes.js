const express = require("express");
const Booking = require("../models/Booking");

const router = express.Router();

router.get("/", async (req, res) => {
    try {
        const bookings = await Booking.find().sort({ createdAt: -1 });

        res.json({
            success: true,
            bookings: bookings
        });
    } catch (error) {
        console.error("Get bookings error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch bookings"
        });
    }
});

router.get("/availability/:date", async (req, res) => {
    try {
        const bookings = await Booking.find({
            date: req.params.date,
            paymentStatus: "Paid"
        }).select("tableNumber time");

        res.json({
            success: true,
            bookings: bookings
        });
    } catch (error) {
        console.error("Availability error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to check availability"
        });
    }
});

router.patch("/:id/status", async (req, res) => {
    try {
        const { status } = req.body;

        if (!["Pending", "Confirmed", "Rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking status"
            });
        }

        const booking = await Booking.findByIdAndUpdate(
            req.params.id,
            { status: status },
            { new: true }
        );

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        res.json({
            success: true,
            message: "Booking status updated",
            booking: booking
        });

    } catch (error) {
        console.error("Update status error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update booking status"
        });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        res.json({
            success: true,
            booking: booking
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch booking"
        });
    }
});

module.exports = router;