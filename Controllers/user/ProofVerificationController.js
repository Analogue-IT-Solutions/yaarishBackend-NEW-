const User = require('../../Models/userModel');
const axios = require("axios");
const jwt = require("jsonwebtoken");
const { aadhaarSendingOTP, aadhaarVerifyingOTP } = require("../../middleware/aadhaarVerification");

module.exports = {

    aadharSendOtp: async (req, res) => {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const serviceProviderId = decoded.id;
        const { aadhaarNumber } = req.body;
        if (!aadhaarNumber || aadhaarNumber.length !== 12 || !/^\d{12}$/.test(aadhaarNumber)) {
            return res.status(400).json({ status: false, message: "Invalid aadhaar number" });
        }
        try {
            const response = await aadhaarSendingOTP(aadhaarNumber);
            if (response.status) {
                const decryptLink = response.decryptLink;
                const user = await User.findById(serviceProviderId);
                if (user) {
                    user.decryptLink = false;
                    await user.save();
                    return res.status(200).json({
                        status: true,
                        message: response.message,
                        decryptLink: decryptLink
                    });
                } else {
                    return res.status(400).json({ status: false, message: "User not found" });
                }
            } else {
                return res.status(400).json({ status: false, message: response.message });
            }
        } catch (error) {
            console.error(error);
            return res.status(500).json({ status: false, message: "Internal server error" });
        }
    },

    



    verifyAadhaarOTP: async (req, res) => {
        try {
            const authHeader = req.headers.authorization;
            if (!authHeader) {
                return res.status(401).json({ message: 'Authorization header missing' });
            }
            const token = authHeader.split(' ')[1];
            if (!token) {
                return res.status(401).json({ message: 'Token missing' });
            } 
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const serviceProviderId = decoded.id; 
            const user = await User.findById(serviceProviderId);
            if (!user) {
                return res.status(404).json({ message: 'User not found' });
            } 
            const { otp } = req.body;
            if (!otp) {
                return res.status(400).json({
                    status: false,
                    message: "OTP is required."
                });
            } 
            const decryptLink = user.decryptLink;
            if (!decryptLink) {
                return res.status(400).json({
                    status: false,
                    message: "Decrypt link is missing."
                });
            }  
            const aadhaarData = await aadhaarVerifyingOTP(decryptLink, otp);  
            if (!aadhaarData) {
                return res.status(400).json({
                    status: false,
                    message: "Failed to decrypt Aadhaar data."
                });
            } 
            user.aadhaar_data = aadhaarData;
            await user.save(); 
            return res.status(200).json({
                status: true,
                message: "Aadhaar verification successful.",
                data: aadhaarData
            });
        } catch (error) {
            console.error("Error in Aadhaar OTP verification:", error);
            return res.status(500).json({
                status: false,
                message: "Internal server error during Aadhaar OTP verification."
            });
        }
    }
    ,





}