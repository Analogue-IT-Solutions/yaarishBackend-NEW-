const bcrypt = require("bcryptjs");

const movieTheater = require("../../Models/movieTheater");

module.exports = {
    login: async (req, res) => {
        try {
            const { email, password } = req.body;
            if (!email || !password) {
                return res.status(400).json({ message: "Invalid email and password" });
            }
            const theaterExists = await movieTheater.findOne({ email_id: email });
            if (!theaterExists) {
                return res.status(400).json({ message: "Invalid theater details" });
            }
            const matchedPassword = await bcypt
        } catch (error) {
            console.log(error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
}