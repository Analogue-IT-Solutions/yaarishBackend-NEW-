const Screen = require('../../Models/beatTheBox/screenModel');
const MovieTheater = require('../../Models/beatTheBox/movieTheater');
const jwt = require("jsonwebtoken");

module.exports = {
    AddScreen: async (req, res) => {
        try {
            const movieTheaterId = req.movieTheaterId;
            const { screenName } = req.body;
            const existingMovieTheater = await MovieTheater.findById(movieTheaterId);
            if (!existingMovieTheater) {
                return res.status(404).json({ message: 'Movie Theater not found' });
            }
            if (!screenName) {
                return res.status(404).json({ message: 'Screen Name is required' });
            }
            const existingScreen = await Screen.findOne({
                screenName: screenName,
                movieTheater: movieTheaterId
            });
            if (existingScreen) {
                return res.status(400).json({ message: 'Screen Name already exists' });
            }
            await Screen.create({ screenName: screenName, movieTheater: movieTheaterId });
            res.status(201).json({ message: 'Screen created successfully' });
        } catch (error) {
            console.log(error)
            res.status(500).json({
                message: 'Failed to create screen',
                error: error.message,
            });
        }
    },
    updateScreen: async (req, res) => {
        try {
            const movieTheaterId = req.movieTheaterId;
            const { screenName, screenId, status } = req.body;
            const screenExists = await Screen.findById(screenId);
            if (!screenExists) {
                return res.status(400).json({ message: "Invalid screen details" });
            }
            if (screenName) {
                const existingScreen = await Screen.findOne({
                    screenName: screenName,
                    movieTheater: movieTheaterId
                });
                if (existingScreen) {
                    return res.status(400).json({ message: 'Screen Name already exists' });
                }
            }
            screenExists.screenName = screenName || screenExists.screenName;
            screenExists.status = status || screenExists.status;
            await screenExists.save();
            return res.status(200).json({ message: "Updated successfully" });
        } catch (error) {
            res.status(500).json({ message: 'Failed to update screen', error: error.message });
        }
    },
    getScreens: async (req, res) => {
        try {
            const movieTheaterId = req.movieTheaterId;
            const allScreens = await Screen.find({ movieTheater: movieTheaterId, status: 'Active' }).sort({ createdAt: -1 });
            if (!allScreens) {
                return res.status(404).json({ message: "User not found" });
            }
            return res.status(200).json({ allScreens });
        } catch (error) {
            console.error('Error retrieving Screens:', error);
            return res.status(500).json({
                success: false,
                message: 'Internal server error.',
                error: error.message
            });
        }
    },
    checkScreenName: async (req, res) => {
        try {
            const movieTheaterId = req.movieTheaterId;
            const { screenName } = req.body;
            if (!screenName) {
                return res.status(400).json({ message: "Screen Name is required" });
            }
            const lowerCaseScreenName = screenName.toLowerCase();
            const screens = await Screen.find({ movieTheater: movieTheaterId });
            const matchingScreen = screens.find(
                (screen) => screen.screenName.toLowerCase() === lowerCaseScreenName
            );
            if (!matchingScreen) {
                return res.status(200).json({ exists: false });
            } else {
                return res.status(400).json({ exists: true });
            }
        } catch (error) {
            res.status(500).json({ message: 'Failed to update screen', error: error.message });
        }
    }
};