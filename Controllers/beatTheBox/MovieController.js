const Movie = require('../../Models/beatTheBox/Movie.js');
const MovieTheater = require('../../Models/beatTheBox/movieTheater.js');
const Screen = require('../../Models/beatTheBox/screenModel.js');
const { uploadFile, deleteFile } = require("../../middleware/awsMiddleware.js");

module.exports = {
  createMovie: async (req, res) => {
    try {
      const movieTheaterId = req.movieTheaterId;
      const existingMovieTheater = await MovieTheater.findById(movieTheaterId);
      if (!existingMovieTheater) {
        return res.status(404).json({ message: "Movie Theater not found." });
      }
      const location = existingMovieTheater.location;
      // if (!location) {
      //   return res.status(400).json({ message: "Location not found for the Movie Theater." });
      // }
      const { movieName, movieGenre, duration, censorship, language, screenId } = req.body;
      if (!movieName || !movieGenre || !duration || !censorship || !language || !screenId) {
        return res.status(400).json({ message: 'Missing required fileds' });
      }
      const moviePoster = req.files ? req.files.moviePoster : null;
      if (!moviePoster) {
        return res.status(400).json({ message: 'Invalid Poster' })
      }
      const screenExists = await Screen.findById(screenId);
      if (!screenExists) {
        return res.status(400).json({ meesage: "Invalid screen details" });
      }
      const poster = await uploadFile(moviePoster, "test-bucket-jonnas", "Movie");
      if (!poster) {
        return res.status(400).json({ meesage: "Invalid poster" })
      }
      await Movie.create({ movieName, movieGenre, duration, censorship, language, moviePoster: poster, screen: screenId, location });
      res.status(201).json({ message: 'Movie created successfully' });
    } catch (error) {
      res.status(500).json({ message: 'Failed to create movie', error: error.message });
    }
  },

  updateMovie: async (req, res) => {
    try {
      const { movieName, movieGenre, duration, censorship, language, status, movieId } = req.body;
      const moviePoster = req.files ? req.files.moviePoster : null;
      const movieExists = await Movie.findById(movieId);
      if (!movieExists) {
        return res.status(400).json({ meesage: "Invalid screen details" });
      }
      movieExists.movieName = movieName || movieExists.movieName;
      movieExists.movieGenre = movieGenre || movieExists.movieGenre;
      movieExists.duration = duration || movieExists.duration;
      movieExists.censorship = censorship || movieExists.censorship;
      movieExists.language = language || movieExists.language;
      movieExists.status = status || movieExists.status;
      if (moviePoster) {
        await deleteFile(movieExists.moviePoster, "test-bucket-jonnas", "Movie");
        const poster = await uploadFile(moviePoster, "test-bucket-jonnas", "Movie");
        movieExists.moviePoster = poster;
      }
      await movieExists.save();
      return res.status(200).json({ message: 'Movie updated successfully' });
    } catch (error) {
      res.status(500).json({ message: 'Failed to update movie', error: error.message });
    }
  },

  getMovies: async (req, res) => {
    try {
      const screenId = req.params.id;
      if (!screenId) {
        return res.status(400).json({ meesage: "Invalid screen Id" });
      }
      const movies = await Movie.find({ screen: screenId, status: 'Active' }).sort({ createdAt: -1 });
      return res.status(200).json({ movies });
    } catch (error) {
      res.status(500).json({ message: 'Failed to retrieve movies', error: error.message });
    }
  },


  getAllMovie: async (req, res) => {
    try {
      const movieTheaterId = req.movieTheaterId;
      const movieTheater = await MovieTheater.findById(movieTheaterId);
      if (!movieTheater) {
        return res.status(404).json({ message: 'Movie theater not found' });
      }
      const movies = await Movie.find({
        status: 'Active',
        location: location,
      }).sort({ createdAt: -1 });
      return res.status(200).json({ movies });
    } catch (error) {
      return res.status(500).json({ message: 'Failed to retrieve movies', error: error.message });
    }
  },

  getMovieById: async (req, res) => {
    try {
      const movieId = req.params.id;
      const movie = await Movie.findById(movieId);
      if (!movie) {
        return res.status(404).json({ message: 'Movie not found' });
      }
      return res.status(200).json({ movie });
    } catch (error) {
      res.status(500).json({ message: 'Failed to retrieve movie', error: error.message });
    }
  },
}