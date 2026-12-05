
const express = require("express");
const Razorpay = require("razorpay");
const crypto = require("crypto");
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

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
});

// CREATE RAZORPAY ORDER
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

        if (!Number.isFinite(total) || total <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment amount"
            });
        }

        if (!bookingType || !tableNumber || !date || !time || !guests) {
            return res.status(400).json({
                success: false,
                message: "Incomplete booking details"
            });
        }

        const { data: existingBooking, error: checkError } =
            await supabase
                .from("bookings")
                .select("id")
                .eq("table_number", String(tableNumber))
                .eq("booking_date", date)
                .eq("booking_time", time)
                .eq("payment_status", "Paid")
                .maybeSingle();

        if (checkError) throw checkError;

        if (existingBooking) {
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
                foodItems: JSON.stringify(
                    Array.isArray(foodItems) ? foodItems : []
                )
            }
        });

        return res.status(201).json({
            success: true,
            order,
            keyId: process.env.RAZORPAY_KEY_ID
        });

    } catch (error) {
        console.error("Create order error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create payment order"
        });
    }
});

// VERIFY PAYMENT AND SAVE BOOKING IN SUPABASE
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

        // Verify Razorpay signature
        const generatedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(razorpay_order_id + "|" + razorpay_payment_id)
            .digest("hex");

        const received = Buffer.from(razorpay_signature, "hex");
        const generated = Buffer.from(generatedSignature, "hex");

        if (
            received.length !== generated.length ||
            !crypto.timingSafeEqual(received, generated)
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment verification failed"
            });
        }

        // Fetch order and payment directly from Razorpay
        const order = await razorpay.orders.fetch(razorpay_order_id);
        const payment = await razorpay.payments.fetch(razorpay_payment_id);

        if (!order || !payment) {
            return res.status(404).json({
                success: false,
                message: "Payment details not found"
            });
        }

        if (
            payment.order_id !== razorpay_order_id ||
            payment.amount !== order.amount ||
            payment.status !== "captured"
        ) {
            return res.status(400).json({
                success: false,
                message: "Payment is not successfully captured"
            });
        }

        // Prevent saving the same payment twice
        const { data: previousBooking, error: previousError } =
            await supabase
                .from("bookings")
                .select("id")
                .eq("razorpay_order_id", razorpay_order_id)
                .maybeSingle();

        if (previousError) throw previousError;

        if (previousBooking) {
            return res.json({
                success: true,
                message: "Booking already confirmed",
                bookingId: previousBooking.id
            });
        }

        // Read booking details from Razorpay order notes
        const notes = order.notes || {};

        const bookingType = notes.bookingType || "";
        const tableNumber = notes.tableNumber || "";
        const date = notes.date || "";
        const time = notes.time || "";
        const guests = Number(notes.guests) || 0;
        const tableCharge = Number(notes.tableCharge) || 0;
        const foodTotal = Number(notes.foodTotal) || 0;

        let foodItems = [];

        try {
            foodItems = JSON.parse(notes.foodItems || "[]");
            if (!Array.isArray(foodItems)) foodItems = [];
        } catch {
            foodItems = [];
        }

        if (
            !bookingType ||
            !tableNumber ||
            !date ||
            !time ||
            guests <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Booking details missing from payment order"
            });
        }

        // Check table availability again
        const { data: existingBooking, error: checkError } =
            await supabase
                .from("bookings")
                .select("id")
                .eq("table_number", tableNumber)
                .eq("booking_date", date)
                .eq("booking_time", time)
                .eq("payment_status", "Paid")
                .maybeSingle();

        if (checkError) throw checkError;

        if (existingBooking) {
            return res.status(409).json({
                success: false,
                message: "This table is already booked for the selected date and time."
            });
        }

        // Save confirmed booking in Supabase
        const bookingData = {
            booking_type: bookingType,
            table_number: tableNumber,
            booking_date: date,
            booking_time: time,
            guests: guests,
            food_items: foodItems,
            table_charge: tableCharge,
            food_total: foodTotal,
            total_amount: Number(order.amount) / 100,
            razorpay_order_id: razorpay_order_id,
            payment_status: "Paid",
            payment_id: razorpay_payment_id,
            status: "Confirmed"
        };

        const { data: booking, error: insertError } =
            await supabase
                .from("bookings")
                .insert([bookingData])
                .select("id")
                .single();

        if (insertError) throw insertError;

        return res.json({
            success: true,
            message: "Payment verified and booking confirmed successfully",
            bookingId: booking.id
        });

    } catch (error) {
        console.error("Payment verification error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to verify payment or save booking"
        });
    }
});

module.exports = router;
