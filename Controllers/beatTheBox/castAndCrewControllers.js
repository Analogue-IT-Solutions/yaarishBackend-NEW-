const CastAndCrew = require('../../Models/beatTheBox/Cast');
const Crew = require('../../Models/beatTheBox/crew.js');
const Movie = require('../../Models/beatTheBox/Movie');
const { uploadFile, deleteFile } = require("../../middleware/awsMiddleware.js");
const path = require("path");
const AWS = require("aws-sdk");

AWS.config.update({
  accessKeyId: process.env.ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
});

module.exports = {
  createCast: async (req, res) => {
    try {
      const { originalName, nameInMovie } = req.body;
      const { movieId } = req.params;
      const castPhoto = req.files ? req.files.castPhoto : null;
      if (!castPhoto) {
        return res.status(400).json({ message: 'Invalid castPhoto' });
      }
      console.log(originalName, nameInMovie, castPhoto);
      const Photo = await uploadFile(castPhoto, "test-bucket-jonnas", "cast");
      if (!Photo) {
        return res.status(400).json({ message: "Failed to upload castPhoto" });
      }
      const newCastMember = {
        originalName,
        nameInMovie,
        castPhoto: Photo,
      };
      let castAndCrew = await CastAndCrew.findOne();
      if (!castAndCrew) {
        castAndCrew = new CastAndCrew({ cast: [newCastMember] });
      } else {
        castAndCrew.cast.push(newCastMember);
      }
      await castAndCrew.save();
      const movie = await Movie.findById(movieId);
      if (!movie) {
        return res.status(404).json({ message: "Movie not found" });
      }
      const castEntry = {
        castId: castAndCrew._id,
        originalName: newCastMember.originalName,
        nameInMovie: newCastMember.nameInMovie,
        castPhoto: newCastMember.castPhoto,
      };
      movie.cast.push(castEntry);
      await movie.save();

      res.status(201).json({
        message: 'Cast member added successfully',
        cast: castAndCrew.cast,
      });
    } catch (error) {
      console.log(error, 'error')
      res.status(500).json({
        message: 'Failed to add cast member',
        error: error.message,
      });
    }
  },

  createCrew: async (req, res) => {
    try {
      const { originalName, designation } = req.body;
      const { movieId } = req.params;
      
      if (!originalName || !designation || !movieId) {
        return res.status(400).json({ message: 'Missing required fields' });
      }
      const crewPhotoFile = req.files ? req.files.crewPhoto : null;
      if (!crewPhotoFile) {
        return res.status(400).json({ message: 'Crew photo is required' });
      }
      const CrewPic = await uploadFile(crewPhotoFile, 'test-bucket-jonnas', 'crew');
      if (!CrewPic) {
        return res.status(400).json({ message: 'Failed to upload crew photo' });
      }
      const newCrewMember = {
        originalName,
        designation,
        crewPhoto: CrewPic,
      };
      let castAndCrew = await Crew.findOne();
      if (!castAndCrew) {
        castAndCrew = new Crew({ movieId, crew: [newCrewMember] });
      } else {
        castAndCrew.crew.push(newCrewMember);
      }
      await castAndCrew.save();
      const movie = await Movie.findById(movieId);
      if (!movie) {
        return res.status(404).json({ message: 'Movie not found' });
      }
      const crewEntry = {
        crewId: castAndCrew._id,
        originalName: newCrewMember.originalName,
        designation: newCrewMember.designation,
        crewPhoto: newCrewMember.crewPhoto,
      };
      movie.crew.push(crewEntry);
      await movie.save();
  
      res.status(201).json({
        message: 'Crew member added successfully',
        crew: castAndCrew.crew,
      });
    } catch (error) {
      res.status(500).json({
        message: 'Failed to add crew member',
        error: error.message,
      });
    }
  }
  ,

  updateCrew: async (req, res) => {
    try {
      const { crewId, originalName, designation, movieId } = req.body;
      if (!crewId || !originalName || !designation) {
        return res.status(400).json({ message: 'Missing fields required' });
      }
      const crew = await CastAndCrew.findById(crewId);
      if (!crew) {
        return res.status(404).json({ message: 'Crew member not found' });
      }
      let crewPhoto = crew.crewPhoto;
      if (req.files && req.files.crewPhoto) {
        const newCrewPhoto = req.files.crewPhoto;
        crewPhoto = await uploadFile(newCrewPhoto, "test-bucket-jonnas", "crew");
        if (!crewPhoto) {
          return res.status(400).json({ message: "Invalid crewpic" });
        }
      }
      crew.originalName = originalName;
      crew.designation = designation;
      crew.crewPhoto = crewPhoto;
      const updatedCrew = await crew.save();
      if (movieId) {
        const movie = await Movie.findById(movieId);
        if (!movie) {
          return res.status(404).json({ message: 'Movie not found' });
        }
        const crewIndex = movie.crew.indexOf(crewId);
        if (crewIndex !== -1) {
          movie.crewName[crewIndex] = originalName;
          movie.designation[crewIndex] = designation;
          await movie.save();
        } else {
          return res.status(404).json({ message: 'Crew member not found in movie crew list' });
        }
      }
      res.status(200).json({ message: 'Crew updated successfully!', crew: updatedCrew });
    } catch (error) {
      res.status(500).json({ message: 'Error updating crew', error });
    }
  },

  updateCast: async (req, res) => {
    try {
      const { castId, originalName, nameInMovie, movieId } = req.body;

      if (!castId || !originalName || !nameInMovie) {
        return res.status(400).json({ message: 'Cast ID, original name, and name in movie are required.' });
      }
      const existingCast = await CastAndCrew.findById(castId);
      if (!existingCast) {
        return res.status(404).json({ message: 'Cast not found.' });
      }
      let updatedPhoto = existingCast.castPhoto;
      if (req.files && req.files.castPhoto) {
        const castPhoto = req.files.castPhoto;
        updatedPhoto = await uploadFile(castPhoto, "test-bucket-jonnas", "cast");
        if (!updatedPhoto) {
          return res.status(400).json({ message: 'Invalid cast photo.' });
        }
      }
      existingCast.originalName = originalName;
      existingCast.nameInMovie = nameInMovie;
      existingCast.castPhoto = updatedPhoto;

      const savedCast = await existingCast.save();
      const movie = await Movie.findById(movieId);
      if (!movie) {
        return res.status(404).json({ message: 'Movie not found' });
      }
      const castIndex = movie.cast.indexOf(castId);
      if (castIndex !== -1) {
        movie.castName[castIndex] = originalName;
        movie.nameInMovie[castIndex] = nameInMovie;
        await movie.save();
      }
      res.status(200).json({ message: 'Cast updated successfully!', cast: savedCast });
    } catch (error) {
      res.status(500).json({ message: 'Error updating cast', error });
    }
  },











}