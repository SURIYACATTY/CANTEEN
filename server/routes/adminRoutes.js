
const express = require("express");

const router = express.Router();

// Supabase Auth handles admin login on the frontend.
// This route is retained only for legacy compatibility.
router.post("/login", (req, res) => {
    return res.status(410).json({
        success: false,
        message: "Old admin login disabled. Please use Supabase Auth."
    });
});

module.exports = router;
