const Screen = require('../../Models/screenModel');
const MovieTheater = require('../../Models/movieTheater');
const jwt = require("jsonwebtoken");

module.exports = {
    AddScreen: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const movieTheaterId = decoded.id;
    
            console.log('Decoded Token:', decoded);
    
            const existingMovieTheater = await MovieTheater.findById(movieTheaterId);
            if (!existingMovieTheater) {
                return res.status(404).json({ message: "Movie Theater not found" });
            }
    
            console.log('Found Movie Theater:', existingMovieTheater);
    
            // Remove this check if not necessary
            const existingScreen = await Screen.findOne({ movieTheaterId });
            console.log('Existing Screen:', existingScreen);
    
            const newScreen = new Screen({
                screenNumber: req.body.screenNumber,
                movieTheaterId
            });
    
            await newScreen.save();
    
            res.status(201).json({
                message: 'Screen created successfully',
                screen: newScreen
            });
    
        } catch (error) {
            console.error('Error in AddScreen:', error.message);
            res.status(500).json({
                message: 'Failed to create screen',
                error: error.message
            });
        }
    },

    updateScreen: async (req, res) => {
        try {
            const authHeader = req.headers.authorization;
            if (!authHeader || !authHeader.startsWith("Bearer ")) {
                return res.status(400).json({ message: "Bearer token required" });
            }
    
            const token = authHeader.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const movieTheaterId = decoded.id;
            const { id } = req.params;
            const { screenNumber } = req.body;
    
            if (!id) {
                return res.status(400).json({ message: "Screen ID is required" });
            }
            if (!screenNumber) {
                return res.status(400).json({ message: "Screen number is required" });
            }
    
            const screen = await Screen.findOne({ _id: id, movieTheaterId });
            if (!screen) {
                return res.status(404).json({ message: "Screen not found or unauthorized" });
            }
    
            screen.screenNumber = screenNumber;
            await screen.save();
    
            res.status(200).json({
                message: 'Screen updated successfully',
                screen
            });
        } catch (error) {
            if (error.name === 'JsonWebTokenError') {
                return res.status(401).json({ message: "Invalid token" });
            }
            if (error.name === 'TokenExpiredError') {
                return res.status(401).json({ message: "Token expired" });
            }
    
            res.status(500).json({
                message: 'Failed to update screen',
                error: error.message
            });
        }
    },

    getScreens: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const movieTheaterId = decoded.id;

            const screen = await Screen.findById(movieTheaterId);
            if (!screen) {
                return res.status(404).json({ message: "User not found" });
            }
            const allScreens = await Screen.find();
            return res.status(200).json({
                success: true,
                message: 'Screens retrieved successfully.',
                data: allScreens
            });
        } catch (error) {
            console.error('Error retrieving Screens:', error);
            return res.status(500).json({
                success: false,
                message: 'Internal server error.',
                error: error.message
            });
        }
    }
};