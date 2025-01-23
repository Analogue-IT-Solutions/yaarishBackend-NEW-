const SeatLayout = require('../../Models/beatTheBox/seatLayout')
const Screen = require('../../Models/beatTheBox/screenModel');

module.exports = {
    addSeating: async (req, res) => {
        try {
            const { screenId, seatTypes } = req.body;
            if (!seatTypes || !Array.isArray(seatTypes) || seatTypes.length === 0) {
                return res.status(400).json({ message: "Seat types data is required and must be an array" });
            }
            const screenExists = await Screen.findById(screenId);
            if(!screenExists) {
                return res.status(400).json({ message: "Invalid screen details" });
            }
            screenExists.seatLayoutStatus= true;
            screenExists.seatTypes= seatTypes;
            return res.status(200).json({ message: "Seats added successfully" });
        } catch (error) {
            console.log(error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
}