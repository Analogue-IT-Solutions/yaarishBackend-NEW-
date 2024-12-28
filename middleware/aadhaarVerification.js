const axios = require("axios");

exports.aadhaarVerification = (aadhaarNumber) => {
    try {
        if (!aadhaarNumber) {
            return res.json({ status: true, message: "Invalid aadhaar number" });
        }
        
    } catch (error) {
        console.log(error);
        return res.status(500).json({ message: "Internal server error" });
    }
}