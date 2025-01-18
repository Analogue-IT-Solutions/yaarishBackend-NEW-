const Screen = require('../../Models/beatTheBox/screenModel');
const MovieTheater = require('../../Models/beatTheBox/movieTheater');
const jwt = require("jsonwebtoken");

module.exports = {
    AddScreen: async (req, res) => {
        try {
            const authHeader = req.headers.authorization;
            if (!authHeader) {
                return res.status(401).json({ message: 'Authorization header missing' });
            }
            const token = authHeader.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
            const movieTheaterId = decoded.id;
            const existingMovieTheater = await MovieTheater.findById(movieTheaterId);
            if (!existingMovieTheater) {
                return res.status(404).json({ message: 'Movie Theater not found' });
            }
            // const existingScreen = await Screen.findOne({ movieTheater: movieTheaterId, screenNumber: req.body.screenNumber });
            // if (existingScreen) {
            //     return res.status(400).json({ message: 'Screen already exists for this movie theater' });
            // }

            const newScreen = new Screen({
                screenNumber: req.body.screenNumber,
                movieTheater: movieTheaterId,
            });
            await newScreen.save();
            res.status(201).json({
                message: 'Screen created successfully',
                newScreen
            });
        } catch (error) {
            res.status(500).json({
                message: 'Failed to create screen',
                error: error.message,
            });
        }
    },

    updateScreen: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
            const movieTheaterId = decoded.id;
        
            const { id } = req.params;
            const updates = req.body;
        
            const screen = await Screen.findOne({ _id: id, movieTheater: movieTheaterId });
            if (!screen) {
              return res.status(404).json({ message: 'Screen not found or unauthorized access' });
            }
        
            const updatedScreen = await Screen.findByIdAndUpdate(id, updates, { new: true });
            if (!updatedScreen) {
              return res.status(404).json({ message: 'Screen not found' });
            }
        
            res.status(200).json({ message: 'Screen updated successfully', updatedScreen });
          } catch (error) {
            res.status(500).json({ message: 'Failed to update screen', error: error.message });
          }
        },

    getScreens: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
            const movieTheaterId = decoded.id;

            const screen = await Screen.findById(movieTheaterId);
            if (!screen) {
                return res.status(404).json({ message: "User not found" });
            }
            const allScreens = await Screen.find({ status: 'Active' });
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