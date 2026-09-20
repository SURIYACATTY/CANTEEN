const express = require("express");
const Booking = require("../models/Booking");

const router = express.Router();

function adminAuth(req, res, next) {
    const authHeader = req.headers.authorization;

    if (
        !authHeader ||
        authHeader !== "Bearer " + process.env.ADMIN_TOKEN
    ) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized"
        });
    }

    next();
}

router.get("/availability", async (req, res) => {
    try {
        const date = req.query.date;
        const time = req.query.time;

        if (!date || !time) {
            return res.status(400).json({
                success: false,
                message: "Date and time are required"
            });
        }

        const bookings = await Booking.find({
            date: date,
            time: time,
            status: {
                $in: ["Pending", "Confirmed"]
            }
        }).select("tableNumber -_id");

        const bookedTables = bookings.map(function(booking) {
            return booking.tableNumber;
        });

        res.json({
            success: true,
            date: date,
            time: time,
            bookedTables: bookedTables
        });

    } catch (error) {
        console.error("Availability error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to check table availability"
        });
    }
});

router.get("/", adminAuth, async (req, res) => {
    try {
        const bookings = await Booking.find()
            .sort({
                date: 1,
                time: 1,
                createdAt: -1
            });

        res.json({
            success: true,
            bookings: bookings
        });

    } catch (error) {
        console.error("Get bookings error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load bookings"
        });
    }
});

router.get("/:id", adminAuth, async (req, res) => {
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
        console.error("Get booking error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load booking"
        });
    }
});

router.patch("/:id/status", adminAuth, async (req, res) => {
    try {
        const status = req.body.status;

        if (!["Pending", "Confirmed", "Rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking status"
            });
        }

        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        if (status === "Confirmed") {
            const conflict = await Booking.findOne({
                _id: {
                    $ne: booking._id
                },
                tableNumber: booking.tableNumber,
                date: booking.date,
                time: booking.time,
                status: "Confirmed"
            });

            if (conflict) {
                return res.status(409).json({
                    success: false,
                    message: "This table is already confirmed for the selected date and time"
                });
            }
        }

        booking.status = status;

        await booking.save();

        res.json({
            success: true,
            message:
                status === "Confirmed"
                    ? "Booking accepted successfully"
                    : status === "Rejected"
                    ? "Booking rejected successfully"
                    : "Booking moved to pending",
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

module.exports = router;