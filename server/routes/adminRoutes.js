
const express = require("express");

const router = express.Router();

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        if (
            email !== process.env.ADMIN_EMAIL ||
            password !== process.env.ADMIN_PASSWORD
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid admin credentials"
            });
        }

        if (!process.env.ADMIN_TOKEN) {
            return res.status(500).json({
                success: false,
                message: "ADMIN_TOKEN is not configured"
            });
        }

        res.json({
            success: true,
            message: "Admin login successful",
            token: process.env.ADMIN_TOKEN
        });

    } catch (error) {
        console.error("Admin login error:", error);

        res.status(500).json({
            success: false,
            message: "Admin login failed"
        });
    }
});

module.exports = router;

