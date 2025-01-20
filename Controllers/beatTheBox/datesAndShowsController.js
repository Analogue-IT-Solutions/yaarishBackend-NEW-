const mongoose = require("mongoose");

const datesAndShows = require("../../Models/beatTheBox/datesAndShows.js");
const Shows = require("../../Models/beatTheBox/showTiming.js");
const Movie = require("../../Models/beatTheBox/Movie.js");

module.exports = {
    getDatesAndShows: async (req, res) => {
        try {
            const movieId = req.params.id;
            if (!movieId) {
                return res.status(400).json({ message: "Invalid movie Id" });
            }
            const movieExists = await Movie.findById(movieId);
            if (!movieExists) {
                return res.status(400).json({ message: "Invalid movie details" });
            }
            const datesAndTimes = await datesAndShows.find({ movie: movieId });
            return res.status(200).json({ datesAndTimes });
        } catch (error) {
            console.log(error);
            return res.status(500).json({ message: "Internal server error" });
        }
    },
    addDatesAndShows: async (req, res) => {
        try {
            const { movieId, date, show } = req.body;
            if (!movieId || !date || !Array.isArray(show) || show.length === 0) {
                return res.status(400).json({ message: "Invalid input: movieId, date, and show aare required." });
            }
            if (!movieId) {
                return res.status(400).json({ message: "Invalid movie Id" });
            }
            const movieExists = await Movie.findById(movieId);
            if (!movieExists) {
                return res.status(400).json({ message: "Invalid movie details" });
            }
            const allocatedScreenId = movieExists.screen;
            const invalidShow = await Shows.findOne({
                _id: { $in: show },
                screenId: { $ne: allocatedScreenId }
            });
            if (invalidShow) {
                return res.status(400).json({
                    error: `Show with ID ${invalidShow._id} is not allocated to the correct screen.`
                });
            }
            const [day, month, year] = date.split('/');
            if (!day || !month || !year) {
                return res.status(400).json({ message: "Invalid date format. Please use DD/MM/YYYY." });
            }
            const formattedDate = new Date(`${year}-${month}-${day}`);
            const conflictingShows = await datesAndShows.find({
                date: formattedDate,
                show: { $in: show },
            });
            if (conflictingShows.length > 0) {
                return res.status(400).json({
                    message: `One or more shows are already scheduled for this date.`,
                });
            }
            await datesAndShows.create({ movie: movieId, screen: movieExists.screen, date: formattedDate, show });
            return res.status(200).json({ message: "Date and Time added successfully" });
        } catch (error) {
            console.log(error);
            return res.status(500).json({ message: "Internal server error" });
        }
    },
    updateDatesAndShows: async (req, res) => {
        try {
            const {dateId} = req.params
            const { movieId, date, show, status } = req.body;
            if (!movieId || !date || !Array.isArray(show) || show.length === 0) {
                return res.status(400).json({ message: "Invalid input: movieId, date, and show are required." });
            }
            const existingRecord = await datesAndShows.findById(dateId);
            if (!existingRecord) {
                return res.status(404).json({ message: "Record not found." });
            }
            const movieExists = await Movie.findById(movieId);
            if (!movieExists) {
                return res.status(400).json({ message: "Invalid movie details." });
            }
            // const allocatedScreenId = movieExists.screen;
            // const invalidShow = await Shows.findOne({
            //     _id: { $in: show },
            //     screenId: { $ne: allocatedScreenId },
            // });
            // if (invalidShow) {
            //     return res.status(400).json({
            //         error: `Show with ID ${invalidShow._id} is not allocated to the correct screen.`,
            //     });
            // }
            const [day, month, year] = date.split('/');
            if (!day || !month || !year) {
                return res.status(400).json({ message: "Invalid date format. Please use DD/MM/YYYY." });
            }
            const formattedDate = new Date(`${year}-${month}-${day}`);
            const conflictingShows = await datesAndShows.find({
                _id: { $ne: dateId },
                date: formattedDate,
                show: { $in: show },
            });
            if (conflictingShows.length > 0) {
                return res.status(400).json({
                    message: `One or more shows are already scheduled for this date.`,
                });
            }
            existingRecord.movie = movieId;
            existingRecord.screen = movieExists.screen;
            existingRecord.date = formattedDate;
            existingRecord.show = show;
            existingRecord.status = status;
            await existingRecord.save();
            return res.status(200).json({ message: "Date and Time updated successfully." });
        } catch (error) {
            console.error(error);
            return res.status(500).json({ message: "Internal server error." });
        }
    },


    
}
// if (isNaN(formattedDate.getTime())) {
//     return res.status(400).json({ message: "Invalid date format. Please provide a valid date." });
// }