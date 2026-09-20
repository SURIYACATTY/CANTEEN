const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 15000,
            connectTimeoutMS: 15000,
            socketTimeoutMS: 15000,
            autoSelectFamily: true,
            autoSelectFamilyAttemptTimeout: 5000
        });

        console.log("MongoDB connected successfully");
    } catch (error) {
        console.error("MongoDB connection failed");
        console.error("Message:", error.message);
        console.error("Reason:", error.reason || "No additional reason");
        process.exit(1);
    }
};

module.exports = connectDB;