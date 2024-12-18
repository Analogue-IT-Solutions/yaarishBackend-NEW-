const MovieTheater = require('../../Models/movieTheater');
const MovieDetails = require('../../Models/movieDetails');
const BankDetails = require('../../Models/BankDetails.js');
const { uploadFile, deleteFile } = require("../../middleware/awsMiddleware.js");
const jwt = require("jsonwebtoken");
const { generateToken } = require('../../middleware/authMiddleware');
const bcrypt = require("bcryptjs");

module.exports = {


    login: async (req, res) => {
        try {
            const { name, password, fcm_token } = req.body;

            if (!name || !password) {
                return res.status(400).json({ message: "Email and password are required." });
            }

            const movie = await MovieTheater.findOne();
            if (!userExists) {
                return res.status(404).json({ message: "User not found." });
            }

            if (fcm_token) {
                if (Array.isArray(fcm_token)) {
                    userExists.fcm_token = fcm_token;
                } else {
                    userExists.fcm_token = [...(userExists.fcm_token || []), fcm_token];
                }
                await userExists.save();
            }

            const secretKey = process.env.JWT_SECRET;
            if (!secretKey) {
                throw new Error('JWT secret key is not defined');
            }

            const token = jwt.sign(
                {
                    id: movie._id,
                    movieTheaterId: movie._id,
                    email: movie.email,
                    activeRole: movie.role
                },
                secretKey,
                { expiresIn: '60d' }
            );

            return res.status(200).json({
                message: "Login successful",
                user: {
                    id: userExists._id,
                    token
                },
            });
        } catch (error) {
            console.error("Error during login:", error.message);
            return res.status(500).json({ message: "Server error", error: error.message });
        }
    },

    movie_Details: async (req, res) => {
        try {
            const defaultLogoUrl = 'https://test-bucket-jonnas.s3.ap-south-1.amazonaws.com/category/1732710930443.png';
            let logoUrl = defaultLogoUrl;
            if (req.file) {
                logoUrl = await this.uploadFile(req.file, 'test-bucket-jonnas', 'logos');
            }

            const movieDetails = new MovieDetails({
                theaterName: req.body.theaterName,
                Location: req.body.Location,
                Area: req.body.Area,
                Address: req.body.Address,
                Screens: req.body.Screens,
                theaterLogo: logoUrl,
                Movie_Details: req.body.Movie_Details || true,
                status: req.body.status || 'Active'
            });
            await movieDetails.save();
            res.status(201).json({
                message: 'Movie details created successfully!',
                movieDetails
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({
                message: 'Failed to create movie details.',
                error: error.message
            });
        }
    },

    bank_Details: async (req, res) => {
        try {
            const bankDetails = new BankDetails({
                bankName: req.body.bankName,
                accountNumber: req.body.accountNumber,
                accountType: req.body.accountType,
                Branch: req.body.Branch,
                IFSC_code: req.body.IFSC_code,
                Bank_Details: req.body.Bank_Details || true,
                status: req.body.status || 'Active'
            });

            await bankDetails.save();

            res.status(201).json({
                message: 'Bank details created successfully!',
                bankDetails
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({
                message: 'Failed to create bank details.',
                error: error.message
            });
        }

    }
};


