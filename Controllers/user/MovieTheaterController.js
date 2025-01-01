const MovieTheater = require('../../Models/movieTheater');
const mongoose = require('mongoose');
const MovieDetails = require('../../Models/movieDetails');
const BankDetails = require('../../Models/BankDetails.js');
const { body, validationResult } = require('express-validator');
const otpStore = []
const otpCache = new Map();
const { uploadFile, deleteFile } = require("../../middleware/awsMiddleware.js");
const { sendOtp } = require('../../middleware/LoginMiddleware.js');
const jwt = require("jsonwebtoken");
const { generateToken } = require('../../middleware/authMiddleware');
const bcrypt = require("bcryptjs");
const nodemailer = require('nodemailer'); const { generateRandomPassword } = require('../../middleware/LoginMiddleware.js');
const { sendMailCredentials } = require('../../middleware/LoginMiddleware.js');

module.exports = {


    register_movie: async (req, res) => {
        try {
            const { Movie_theater_name, email_id, phone_number, Executive, fcm_token } = req.body;

            const existingUser = await MovieTheater.findOne({ email_id });
            if (existingUser) {
                return res.status(400).json({ message: 'Movie theater already registered with this email ID.' });
            }
            const generatedPassword = await generateRandomPassword();
            const hashedPassword = await bcrypt.hash(generatedPassword, 10);
            const newMovieTheater = new MovieTheater({
                Movie_theater_name,
                email_id,
                phone_number,
                password: hashedPassword,
                role: 'movie_theater',
                Executive,
                fcm_token: Array.isArray(fcm_token) ? fcm_token : [fcm_token],
            });
            await newMovieTheater.save();
            await sendMailCredentials(email_id, Movie_theater_name, generatedPassword);
            res.status(201).json({ message: 'Movie theater registered successfully.' });
        } catch (error) {
            console.error('Error in register_movie:', error);
            res.status(500).json({ message: 'An error occurred while registering the movie theater.' });
        }
    },


    login: async (req, res) => {
        try {
            const { email_id, password, fcm_token } = req.body;

            if (!email_id || !password) {
                return res.status(400).json({ message: "name and password are required." });
            }
            const movie = await MovieTheater.findOne({ email_id })
                .populate('movie_details')
                .populate('bank_details')
                .populate('Movie_theater_name');

            if (!movie) {
                return res.status(404).json({ message: "User not found." });
            }

            const isPasswordMatch = await bcrypt.compare(password, movie.password);
            if (!isPasswordMatch) {
                return res.status(401).json({ message: "Invalid password." });
            }

            if (fcm_token) {
                if (Array.isArray(fcm_token)) {
                    movie.fcm_token = fcm_token;
                } else {
                    movie.fcm_token = [...(movie.fcm_token || []), fcm_token];
                }
                await movie.save();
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
                // user: {
                    Movie_theater_name: movie.Movie_theater_name,
                    token: token,
                    movie_details: movie.movie_details,
                    bank_details: movie.bank_details,
                // },
            });
            console.log(user)
        } catch (error) {
            console.error("Error during login:", error.message);
            return res.status(500).json({ message: "Server error", error: error.message });
        }
    },

    change_Password_otp: async (req, res) => {
        try {
            const { email_id } = req.body;
            if (!email_id) {
                return res.status(400).json({ message: "Email is required." });
            }

            const userExists = await MovieTheater.findOne({ email_id });
            if (!userExists) {
                return res.status(404).json({ message: "User not found" });
            }

            const otpSent = await sendOtp(req, res);
            if (!otpSent) {
                return res.status(429).json({ message: "otp sent" });
            }

            const otpCache = {
                otp: otpStore['otp'],
                time: Date.now()
            };
            otpStore[email_id] = otpCache;

            return res.status(200).json({ message: "OTP sent successfully." });
        } catch (error) {
            console.error("Error during sending OTP:", error.message);
            return res.status(500).json({ message: "Server error", error: error.message });
        }
    }
    ,

    verify_otp_movie: async (req, res) => {
        try {

            await body('otp')
                .notEmpty().withMessage('OTP is required')
                .run(req);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }
            if (!req.headers.authorization) {
                return res.status(401).json({ error: 'Authorization header missing' });
            }
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const movieTheaterId = decoded.id;
            if (!mongoose.Types.ObjectId.isValid(movieTheaterId)) {
                return res.status(400).json({ error: 'Invalid user ID' });
            }
            const Movie = await MovieTheater.findById(movieTheaterId);
            if (!Movie) {
                return res.status(404).json({ error: 'Movie not found' });
            }
            const otp = Movie.otp;
            // if (!otp) {
            //     return res.status(400).json({ error: 'OTP not found' });
            // }
            // if (otp !== req.body.otp) {
            //     return res.status(400).json({ error: 'Invalid OTP' });
            // }
            // const { fcm_token } = req.body;
            // if (fcm_token && Array.isArray(fcm_token)) {
            //     user.fcm_token = fcm_token;
            //     await user.save();
            // } else if (fcm_token) {
            //     user.fcm_token = [fcm_token];
            //     await user.save();
            // }
            Movie.otp_status = 'Verified';
            await Movie.save();
            return res.status(200).json({
                message: "OTP Verified",
                userName: Movie.name,
            });
        } catch (error) {
            return res.status(500).json({ error: 'Server error', message: error.message });
        }
    },

    change_password: async (req, res) => {
        try {
            const { newPassword, re_enterNewPassword } = req.body;

            if (!newPassword || !re_enterNewPassword) {
                return res.status(400).json({ message: "Both password fields are required." });
            }
            if (newPassword !== re_enterNewPassword) {
                return res.status(400).json({ message: "Passwords do not match." });
            }
            const movieTheaterId = req.movie.id;
            const hashedPassword = await bcrypt.hash(newPassword, 10);
            await MovieTheater.updateOne({ _id: movieTheaterId }, { password: hashedPassword });
            return res.status(200).json({ message: "Password updated successfully." });
        } catch (error) {
            return res.status(500).json({ message: "An error occurred. Please try again later." });
        }
    },



    movie_Details: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const movieTheaterId = decoded.id;
        
            console.log('Decoded Token:', decoded);
        
            const existingMovieTheater = await MovieTheater.findById(movieTheaterId);
            if (!existingMovieTheater) {
                return res.status(404).json({ message: "Movie Theater not found" });
            }
        
            const defaultLogoUrl = 'https://test-bucket-jonnas.s3.ap-south-1.amazonaws.com/category/1732710930443.png';
            let logoUrl = defaultLogoUrl;
            if (req.file) {
                logoUrl = await this.uploadFile(req.file, 'test-bucket-jonnas', 'logos');
            }
        
            const { theaterName, Location, Area, Address, Screens } = req.body;
            if (!theaterName || !Location || !Area || !Address || !Screens) {
                return res.status(400).json({
                    message: 'Missing required fields.'
                });
            }
        
            const movieDetails = new MovieDetails({
                theaterName,
                Location,
                Area,
                Address,
                Screens,
                theaterLogo: logoUrl,
                status: req.body.status || 'Active',
            });
        
            await movieDetails.save();
        
           
            existingMovieTheater.movie_details = true;
            await existingMovieTheater.save();
        
            const secretKey = process.env.JWT_SECRET;
            if (!secretKey) {
                throw new Error('JWT secret key is not defined');
            }
        
            const movieToken = jwt.sign(
                {
                    id: movieDetails._id,
                    theaterName: movieDetails.theaterName,
                    status: movieDetails.status,
                },
                secretKey,
                { expiresIn: '60d' }
            );
        
            res.status(201).json({
                message: 'Movie details created successfully!',
                token: movieToken,
            });
        
        } catch (error) {
            console.error(error);
            res.status(500).json({
                message: 'Failed to create movie details.',
                error: error.message,
            });
        }
    }
    
    ,

    bank_Details: async (req, res) => {
        try {
            const token = req.headers.authorization?.split(' ')[1];
            if (!token) {
                return res.status(400).json({ message: "Authorization token missing" });
            }
    
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const movieTheaterId = decoded.id;
    
            const existingMovieTheater = await MovieTheater.findById(movieTheaterId);
            if (!existingMovieTheater) {
                return res.status(404).json({ message: "Movie Theater not found" });
            }
    
            const { bankName, accountNumber, accountType, Branch, IFSC_code, status = 'Active' } = req.body;
            if (!bankName || !accountNumber || !accountType || !Branch || !IFSC_code) {
                return res.status(400).json({ message: 'Missing required bank details fields' });
            }
    
            const bankDetails = new BankDetails({
                bankName,
                accountNumber,
                accountType,
                Branch,
                IFSC_code,
                status
            });
    
            await bankDetails.save();
    
            existingMovieTheater.bank_details = true;
            await existingMovieTheater.save();
    
            const bankToken = jwt.sign(
                {
                    id: bankDetails._id,
                    bankName: bankDetails.bankName,
                    status: bankDetails.status,
                },
                process.env.JWT_SECRET,
                { expiresIn: '60d' }
            );
    
            res.status(201).json({
                message: 'Bank details created successfully!',
                token: bankToken
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({
                message: 'Failed to create bank details.',
                error: error.message
            });
        }
    }
    
    ,

    updateBankDetails: async (req, res) => {
        try {
            const bankDetails = await BankDetails.findById(req.params.id);

            if (!bankDetails) {
                return res.status(404).json({
                    message: 'Bank details not found.'
                });
            }

            if (req.body.bankName) bankDetails.bankName = req.body.bankName;
            if (req.body.accountNumber) bankDetails.accountNumber = req.body.accountNumber;
            if (req.body.accountType) bankDetails.accountType = req.body.accountType;
            if (req.body.Branch) bankDetails.Branch = req.body.Branch;
            if (req.body.IFSC_code) bankDetails.IFSC_code = req.body.IFSC_code;
            if (req.body.Bank_Details !== undefined) bankDetails.Bank_Details = req.body.Bank_Details;
            if (req.body.status) bankDetails.status = req.body.status;

            await bankDetails.save();

            res.status(200).json({
                message: 'Bank details updated successfully!',
                bankDetails
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({
                message: 'Failed to update bank details.',
                error: error.message
            });
        }
    }

};


