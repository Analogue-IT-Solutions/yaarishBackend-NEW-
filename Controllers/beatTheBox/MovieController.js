const Movie = require('../../Models/beatTheBox/Movie.js');
const { uploadFile, deleteFile } = require("../../middleware/awsMiddleware.js");
const path = require("path");
const AWS = require("aws-sdk");
const jwt = require("jsonwebtoken");

AWS.config.update({
  accessKeyId: process.env.ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
});

module.exports = {
  createMovie: async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({ message: 'Authorization header missing' });
      }
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
      const movieTheaterId = decoded.id;
      const { movieName, movieType, duration, censorship, language } = req.body;
      if (!movieName || !movieType || !duration || !censorship || !language) {
        return res.status(400).json({ message: 'Missing required fileds' });
      }
      const moviePoster = req.files ? req.files.moviePoster : null;
      if (!moviePoster) {
        return res.status(400).json({ message: 'Invalid Poster' })
      }
      const poster = await uploadFile(moviePoster, "test-bucket-jonnas", "Movie");
      if (!poster) {
        return res.status(400).json({ meesage: "Invalid poster" })
      }
      const movie = new Movie({
        movieName,
        movieType,
        duration,
        censorship,
        language,
        moviePoster: poster

      });
      await movie.save();
      res.status(201).json({ message: 'Movie created successfully', movie });
    } catch (error) {
      res.status(500).json({ message: 'Failed to create movie', error: error.message });
    }
  },

  getMovies: async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({ message: 'Authorization header missing' });
      }
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
      const movieTheaterId = decoded.id;
      const movies = await Movie.find({ status: "Active" });
      res.status(200).json(movies);
    } catch (error) {
      res.status(500).json({ message: 'Failed to retrieve movies', error: error.message });
    }
  },

  getMovieById: async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({ message: 'Authorization header missing' });
      }
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
      const movieTheaterId = decoded.id;
      const { id } = req.params;
      const movie = await Movie.findById(id);
      if (!movie) {
        return res.status(404).json({ message: 'Movie not found' });
      }
      res.status(200).json(movie);
    } catch (error) {
      res.status(500).json({ message: 'Failed to retrieve movie', error: error.message });
    }
  },

  updateMovie: async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({ message: 'Authorization header missing' });
      }
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
      const movieTheaterId = decoded.id;
      const { id } = req.params;
      const updates = req.body;
      const updatedMovie = await Movie.findByIdAndUpdate(id, updates, { new: true });
      if (!updatedMovie) {
        return res.status(404).json({ message: 'Movie not found' });
      }
      res.status(200).json({ message: 'Movie updated successfully', updatedMovie });
    } catch (error) {
      res.status(500).json({ message: 'Failed to update movie', error: error.message });
    }
  }
}