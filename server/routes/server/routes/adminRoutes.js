
const express = require("express");
const crypto = require("crypto");

const router = express.Router();

const activeTokens = new Set();

function safeCompare(a, b) {
    const first = Buffer.from(a || "");
    const second = Buffer.from(b || "");

    if (first.length !== second.length) {
        return false;
    }

    return crypto.timingSafeEqual(first, second);
}

function authenticateAdmin(req, res, next) {
    const authHeader = req.headers.authorization || "";

    if (!authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Admin login required"
        });
    }

    const token = authHeader.slice(7);

    if (!activeTokens.has(token)) {
        return res.status(401).json({
            success: false,
            message: "Invalid admin session"
        });
    }

    req.adminToken = token;
    next();
}

router.post("/login", (req, res) => {
    try {
        const { email, password } = req.body;

        const validEmail = safeCompare(
            email,
            process.env.ADMIN_EMAIL
        );

        const validPassword = safeCompare(
            password,
            process.env.ADMIN_PASSWORD
        );

        if (!validEmail || !validPassword) {
            return res.status(401).json({
                success: false,
                message: "Invalid admin email or password"
            });
        }

        const token = crypto.randomBytes(32).toString("hex");

        activeTokens.add(token);

        res.json({
            success: true,
            message: "Admin login successful",
            token: token
        });

    } catch (error) {
        console.error("Admin login error:", error);

        res.status(500).json({
            success: false,
            message: "Admin login failed"
        });
    }
});

router.post("/logout", authenticateAdmin, (req, res) => {
    activeTokens.delete(req.adminToken);

    res.json({
        success: true,
        message: "Admin logged out"
    });
});

router.get("/check", authenticateAdmin, (req, res) => {
    res.json({
        success: true,
        message: "Admin session is valid"
    });
});

module.exports = router;

