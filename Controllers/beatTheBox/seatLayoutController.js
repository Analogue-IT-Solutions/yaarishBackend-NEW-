const Screen = require('../../Models/beatTheBox/screenModel');

module.exports = {
    addSeating: async (req, res) => {
        try {
            const screenId = req.params.id;
            const { seatTypes } = req.body;
            if (!screenId) {
                return res.status(400).json({ message: "Invalid screen Id" });
            }
            const screenExists = await Screen.findById(screenId);
            if (!screenExists) {
                return res.status(400).json({ message: "Invalid screen details" });
            }
            if (!seatTypes || !Array.isArray(seatTypes) || seatTypes.length === 0) {
                return res.status(400).json({ message: "Seat types data is required and must be an array" });
            }
            screenExists.seatLayoutStatus = true;
            screenExists.seatTypes = seatTypes;
            await screenExists.save();
            return res.status(200).json({ message: "Seats added successfully" });
        } catch (error) {
            console.log(error);
            return res.status(500).json({ message: "Internal server error" });
        }
    },
    screenBasedSeats: async (req, res) => {
        try {
            const screenId = req.params.id;
            if (!screenId) {
                return res.status(400).json({ message: "Invalid screen Id" });
            }
            const screenExists = await Screen.findById(screenId);
            if (!screenExists) {
                return res.status(400).json({ message: "Invalid screen details" });
            }
            return res.status(200).json({ seatsLayout: screenExists.seatTypes })
        } catch (error) {
            console.log(error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
}