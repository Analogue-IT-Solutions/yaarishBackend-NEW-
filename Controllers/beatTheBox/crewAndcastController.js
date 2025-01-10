const CrewAndCast = require('../../Models/beat the box/cast.js');
const MovieTheater = require('../../Models/beat the box/movieTheater');
const { uploadFile, deleteFile } = require("../../middleware/awsMiddleware.js");
const jwt = require("jsonwebtoken");
const path = require("path");
const AWS = require("aws-sdk");

AWS.config.update({
    accessKeyId: process.env.ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION,
});

const s3 = new AWS.S3();


module.exports = {
    addMembers: async (req, res) => {
        try {
            const movieTheaterId = req.movieTheaterId;
            // console.log(movieTheaterId)
            const existingMovieTheater = await MovieTheater.findById(movieTheaterId);
            if (!existingMovieTheater) {
                return res.status(404).json({ message: "Movie Theater not found" });
            }
            const crewLogo = req.files ? req.files.crewLogo : null;
            const castLogo = req.files ? req.files.castLogo : null;
            if (!castLogo) {
                return res.status(400).json({ message: 'Invalid Image' })
            }
            if (!crewLogo) {
                return res.status(400).json({ message: 'Invalid Image' })
            }
            const castImage = await uploadFile(castLogo, "test-bucket-jonnas", "castAndcrew");
            // console.log(castImage);
            if (!castImage) {
                return res.status(404).json({ message: "invalid castImage " })
            }
            const crewImage = await uploadFile(crewLogo, "test-bucket-jonnas", "castAndcrew");
            // console.log(crewImage);
            if (!crewImage) {
                return res.status(404).json({ message: "invalid crewImage " })
            }
            const { cast, crew } = req.body;
            const parsedCast = Array.isArray(cast)
                ? cast.map((member) => ({
                    originalName: member.originalName,
                    nameInMovie: member.nameInMovie,
                    castlogo: castImage,
                }))
                : [];

            const parsedCrew = Array.isArray(crew)
                ? crew.map((member) => ({
                    originalname: member.originalname,
                    designation: member.designation,
                    crewlogo: member.crewlogo,
                }))
                : [];
            const newCrewAndCast = new CrewAndCast({
                cast: parsedCast,
                crew: parsedCrew,
            });
            await newCrewAndCast.save();
            return res.status(201).json({
                message: "Cast and crew added successfully",
                data: newCrewAndCast,
            });
        } catch (error) {
            console.error(error);
            return res.status(500).json({ message: "Internal server error", error });
        }
    },
}