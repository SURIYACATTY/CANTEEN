
const express = require("express");
const { createClient } = require("@supabase/supabase-js");

const router = express.Router();

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY,
    {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    }
);

// Verify Supabase admin session
async function adminAuth(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        const token = authHeader.substring(7);

        const { data: userData, error: userError } =
            await supabase.auth.getUser(token);

        if (userError || !userData.user) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired session"
            });
        }

        const { data: admin, error: adminError } = await supabase
            .from("admin_users")
            .select("user_id")
            .eq("user_id", userData.user.id)
            .maybeSingle();

        if (adminError || !admin) {
            return res.status(403).json({
                success: false,
                message: "Admin access denied"
            });
        }

        req.adminUser = userData.user;
        next();

    } catch (error) {
        console.error("Admin authentication error:", error);

        return res.status(500).json({
            success: false,
            message: "Authentication failed"
        });
    }
}

// PUBLIC: Check table availability
router.get("/availability", async (req, res) => {
    try {
        const { date, time } = req.query;

        if (!date || !time) {
            return res.status(400).json({
                success: false,
                message: "Date and time are required"
            });
        }

        const { data: bookings, error } = await supabase
            .from("bookings")
            .select("table_number")
            .eq("booking_date", date)
            .eq("booking_time", time)
            .in("status", ["Pending", "Confirmed"])
            .eq("payment_status", "Paid");

        if (error) throw error;

        const bookedTables = [
            ...new Set(bookings.map(item => item.table_number))
        ];

        return res.json({
            success: true,
            date,
            time,
            bookedTables
        });

    } catch (error) {
        console.error("Availability error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to check table availability"
        });
    }
});

// ADMIN: Get all bookings
router.get("/", adminAuth, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("bookings")
            .select("*")
            .order("booking_date", { ascending: true })
            .order("booking_time", { ascending: true });

        if (error) throw error;

        return res.json({
            success: true,
            bookings: data
        });

    } catch (error) {
        console.error("Get bookings error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load bookings"
        });
    }
});

// ADMIN: Get one booking
router.get("/:id", adminAuth, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("bookings")
            .select("*")
            .eq("id", req.params.id)
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        return res.json({
            success: true,
            booking: data
        });

    } catch (error) {
        console.error("Get booking error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load booking"
        });
    }
});

// ADMIN: Update booking status
router.patch("/:id/status", adminAuth, async (req, res) => {
    try {
        const { status } = req.body;

        if (!["Pending", "Confirmed", "Rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking status"
            });
        }

        const { data: booking, error: findError } = await supabase
            .from("bookings")
            .select("*")
            .eq("id", req.params.id)
            .maybeSingle();

        if (findError) throw findError;

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        if (status === "Confirmed") {
            const { data: conflicts, error: conflictError } =
                await supabase
                    .from("bookings")
                    .select("id")
                    .eq("table_number", booking.table_number)
                    .eq("booking_date", booking.booking_date)
                    .eq("booking_time", booking.booking_time)
                    .eq("status", "Confirmed")
                    .neq("id", booking.id);

            if (conflictError) throw conflictError;

            if (conflicts.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: "This table is already confirmed for the selected date and time"
                });
            }
        }

        const { data: updatedBooking, error: updateError } =
            await supabase
                .from("bookings")
                .update({
                    status,
                    updated_at: new Date().toISOString()
                })
                .eq("id", req.params.id)
                .select()
                .single();

        if (updateError) throw updateError;

        return res.json({
            success: true,
            message: status === "Confirmed"
                ? "Booking accepted successfully"
                : status === "Rejected"
                ? "Booking rejected successfully"
                : "Booking moved to pending",
            booking: updatedBooking
        });

    } catch (error) {
        console.error("Update status error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update booking status"
        });
    }
});

module.exports = router;
