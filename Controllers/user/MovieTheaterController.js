const MovieTheater = require('../../Models/movieTheater');
const uploadFile = require('../../middleware/awsMiddleware');
module.exports = {
    movie_Details: async (req, res) => {
        try {
            const { name, Location, Area, Address, Screens, theaterLogo } = req.body;
            if (!name || !Location || !Area || !Address || !Screens) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide all required fields."
                });
            }
            let theaterLogoURL = '';
            if (req.file) {
                const bucketName = 'test-bucket-jonnas';
                const folderName = 'theater-logos';
                theaterLogoURL = await uploadFile(req.file, bucketName, folderName);
            } else {
                return res.status(400).json({
                    success: false,
                    message: "Theater logo file is required."
                });
            }

            const Movie_Details = Boolean(name && Location && Area && Address && Screens && theaterLogoURL);
            const newMovieTheater = new MovieTheater({
                name,
                Location,
                Area,
                Address,
                Screens: Number(Screens),
                theaterLogo: theaterLogoURL,
                Movie_Details: true
            });
            await newMovieTheater.save();
            res.status(201).json({
                success: true,
                message: "Movie theater details saved successfully.",
                data: newMovieTheater
            });
        } catch (error) {
            console.error("Error saving movie theater details:", error);
            res.status(500).json({
                success: false,
                message: "An error occurred while saving movie theater details.",
                error: error.message
            });
        }
    },

    Bank_Details: async (req, res) => {
        try {
            const { name, Location, Area, Address, Screens } = req.body;
            if (!name || !Location || !Area || !Address || !Screens) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide all required fields."
                });
            }

            const Bank_Details = Boolean(name && Location && Area && Address && Screens && theaterLogoURL);
            const newMovieTheater = new MovieTheater({
                name,
                Location,
                Area,
                Address,
                Screens: Number(Screens),
                theaterLogo: theaterLogoURL,
                Bank_Details: true
            });
            await newMovieTheater.save();
            res.status(201).json({
                success: true,
                message: "Movie theater details saved successfully.",
                data: newMovieTheater
            });
        } catch (error) {
            console.error("Error saving movie theater details:", error);
            res.status(500).json({
                success: false,
                message: "An error occurred while saving movie theater details.",
                error: error.message
            });
        }
    }
}