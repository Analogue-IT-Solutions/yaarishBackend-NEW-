const Screen = require('../../Models/screenModel');

module.exports = {
    AddScreen: async (req, res) => {
        try {

            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const movieTheaterId = decoded.id;

            const screen = await Screen.findById(movieTheaterId);
            if (!screen) {
                return res.status(404).json({ message: "User not found" });
            }
            const Screens = new Screen({
                screenNumber: req.body.screenNumber

            });
            await Screens.save();

            res.status(201).json({
                meesage: 'screens created successfully',
                Screens
            });


        } catch (error) {
            console.error(error);
            res.status(500).json({
                message: 'Failed to create Screens',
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