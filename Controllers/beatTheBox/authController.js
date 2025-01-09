const bcrypt = require("bcryptjs");

const movieTheater = require("../../Models/beat the box/movieTheater.js");
const { generateToken } = require("../../middleware/theaterMiddleWare.js");

module.exports = {
    login: async (req, res) => {
        try {
            const { email, password } = req.body;
            // console.log(email, password);
            if (!email || !password) {
                return res.status(400).json({ message: "Invalid email and password" });
            }
            const theaterExists = await movieTheater.findOne({ email: email });
            if (!theaterExists) {
                return res.status(400).json({ message: "Invalid theater details" });
            }
            const isPassordMatched = await theaterExists.matchPassword(password);
            if (!isPassordMatched) {
                return res.status(400).json({ message: "Password is wrong" });
            }
            req.session.theater = theaterExists;
            
            
            return res.status(200).json({ message: "Login successful", token: generateToken(theaterExists._id), screen_status: theaterExists.screen_status, });
        } catch (error) {
            console.log(error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
}