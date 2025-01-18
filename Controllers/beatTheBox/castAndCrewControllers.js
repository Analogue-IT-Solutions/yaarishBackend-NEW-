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
      const { movieId } = req.params;
      const { originalName, nameInMovie } = req.body;
      const castPhoto = req.files ? req.files.castPhoto : null;
  
      if (!castPhoto) {
        return res.status(400).json({ message: 'Invalid castPhoto' });
      } 
      const Photo = await uploadFile(castPhoto, "test-bucket-jonnas", "cast");
      if (!Photo) {
        return res.status(400).json({ message: "Failed to upload castPhoto" });
      } 
      const newCastMember = {
        originalName,
        nameInMovie,
        castPhoto: Photo
      };
      const movie = await Movie.findById(movieId);
      if (!movie) {
        return res.status(404).json({ message: "Movie not found" });
      }
      let castAndCrew = await CastAndCrew.findOne({ movieId });
      if (!castAndCrew) {
        castAndCrew = new CastAndCrew({
          movieId,
          cast: [newCastMember]
        });
      } else {
        castAndCrew.cast.push(newCastMember);
      } 
      await castAndCrew.save();
      const castEntry = {
        castId: castAndCrew._id,
        originalName: newCastMember.originalName,
        nameInMovie: newCastMember.nameInMovie,
        castPhoto: newCastMember.castPhoto,
        movieId
      };
      movie.cast.push(castEntry);
      await movie.save();
      res.status(201).json({
        message: 'Cast member added successfully',
        movie: movieId,
        cast: castAndCrew.cast,
      });
    } catch (error) {
      res.status(500).json({
        message: 'Failed to add cast member',
        error: error.message,
      });
    }
  }
  ,

  createCrew: async (req, res) => {
    try {
      const { movieId } = req.params;
      const { originalName, designation } = req.body;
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
      const movie = await Movie.findById(movieId);
      if (!movie) {
        return res.status(404).json({ message: 'Movie not found' });
      }
      let castAndCrew = await Crew.findOne({ movieId });
      if (!castAndCrew) {
        castAndCrew = new Crew({
          movieId,
          crew: [newCrewMember],
        });
      } else {
        castAndCrew.crew.push(newCrewMember);
      }
      await castAndCrew.save();
      const crewEntry = {
        crewId: castAndCrew._id,
        originalName: newCrewMember.originalName,
        designation: newCrewMember.designation,
        crewPhoto: newCrewMember.crewPhoto,
        movieId
      };
      movie.crew.push(crewEntry);
      await movie.save();
      res.status(201).json({
        message: 'Crew member added successfully',
        movie: movieId,
        crew: castAndCrew.crew,
      });
    } catch (error) {
      res.status(500).json({
        message: 'Failed to add crew member',
        error: error.message,
      });
    }
  },

  updateCrew: async (req, res) => {
    try {
      const { movieId, crewId } = req.params;
      const { originalName, designation } = req.body;
      if (!movieId || !crewId) {
        return res.status(400).json({ message: 'Missing required movieId or crewId' });
      } 
      const crewPhotoFile = req.files ? req.files.crewPhoto : null;
      let updatedCrewPhoto;
      if (crewPhotoFile) {
        updatedCrewPhoto = await uploadFile(crewPhotoFile, 'test-bucket-jonnas', 'crew');
        if (!updatedCrewPhoto) {
          return res.status(400).json({ message: 'Failed to upload new crew photo' });
        }
      } 
      const castAndCrew = await Crew.findOne({ movieId });
      if (!castAndCrew) {
        return res.status(404).json({ message: 'Crew not found for the given movie' });
      }
      const crewMember = castAndCrew.crew.id(crewId);
      if (!crewMember) {
        return res.status(404).json({ message: 'Crew member not found' });
      }
      if (originalName) crewMember.originalName = originalName;
      if (designation) crewMember.designation = designation;
      if (updatedCrewPhoto) crewMember.crewPhoto = updatedCrewPhoto;
      await castAndCrew.save();
      const movie = await Movie.findById(movieId);
      if (!movie) {
        return res.status(404).json({ message: 'Movie not found' });
      } 
      const movieCrewMember = movie.crew.find(c => c.crewId.toString() === crewId);
      if (movieCrewMember) {
        if (originalName) movieCrewMember.originalName = originalName;
        if (designation) movieCrewMember.designation = designation;
        if (updatedCrewPhoto) movieCrewMember.crewPhoto = updatedCrewPhoto;
        await movie.save();
      } 
      res.status(200).json({
        message: 'Crew member updated successfully',
        crewMember,
      });
    } catch (error) {
      res.status(500).json({
        message: 'Failed to update crew member',
        error: error.message,
      });
    }
  },

  updateCast: async (req, res) => {
    try {
      const { movieId, castId } = req.params; 
      const { originalName, nameInMovie } = req.body; 
      const castPhoto = req.files ? req.files.castPhoto : null;
  
      const movie = await Movie.findById(movieId);
      if (!movie) {
        return res.status(404).json({ message: "Movie not found" });
      }
  
      const castAndCrew = await CastAndCrew.findOne({ movieId });
      if (!castAndCrew) {
        return res.status(404).json({ message: "Cast and crew data not found for the specified movie" });
      }
  
      const castMember = castAndCrew.cast.id(castId);
      if (!castMember) {
        return res.status(404).json({ message: "Cast member not found" });
      }
      if (originalName) castMember.originalName = originalName;
      if (nameInMovie) castMember.nameInMovie = nameInMovie;
      if (castPhoto) {
        const Photo = await uploadFile(castPhoto, "test-bucket-jonnas", "cast");
        if (!Photo) {
          return res.status(400).json({ message: "Failed to upload castPhoto" });
        }
        castMember.castPhoto = Photo;
      }
      await castAndCrew.save();
      const movieCastEntry = movie.cast.find(entry => entry.castId.toString() === castId);
      if (movieCastEntry) {
        if (originalName) movieCastEntry.originalName = originalName;
        if (nameInMovie) movieCastEntry.nameInMovie = nameInMovie;
        if (castPhoto) movieCastEntry.castPhoto = castMember.castPhoto;
      }
      await movie.save();
      res.status(200).json({
        message: "Cast member updated successfully",
        movie: movieId,
        cast: castAndCrew.cast,
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to update cast member",
        error: error.message,
      });
    }
  },

  getCast: async (req, res) => {
    try{
      const  castMembers = await CastAndCrew.find();
      const crewMembers = await Crew.find();
      res.status(200).json({
        message: 'Successfully fetched cast and crew details',
        cast: castMembers,
        crew: crewMembers,
      });
    } catch (error) {
      res.status(500).json({message: 'Failed to retrive cast and crew', error: error.message})
    }
  },













}