const Movie = require("../../Models/beat the box/movie");
const Screen = require("../../Models/beat the box/screenModel");

module.exports = {
  addMovie: async (req, res) => {
    try {
      const { MovieName, type, duration, censorship, language, TicketPrice, showTimings } = req.body;
  
      if (!MovieName || !type || !duration || !censorship || !language || !TicketPrice || !showTimings) {
        return res.status(400).json({ message: "All fields are required." });
      }
  
      const allowedCensorship = ["13+", "16+", "18+"];
      if (!allowedCensorship.includes(censorship)) {
        return res.status(400).json({ message: "Invalid censorship value." });
      }
  
      const screenIds = showTimings.map((show) => show.screenId);
      const screens = await Screen.find({ _id: { $in: screenIds } });
      if (screens.length !== screenIds.length) {
        return res.status(400).json({ message: "Invalid screen IDs provided." });
      }
  
      const movie = new Movie({
        MovieName,
        type,
        duration,
        censorship,
        language,
        TicketPrice,
        showTimings,
      });
  
      await movie.save();
      res.status(201).json({ message: "Movie added successfully.", movie });
    } catch (error) {
      res.status(500).json({ message: "Error adding movie.", error });
    }
  }
  ,

  addCrewDetails : async (req, res) => {
    try {
      const { id } = req.params;
      const { castDetails, crewDetails } = req.body;
      const movie = await Movie.findById(id);
      if (!movie) {
        return res.status(404).json({ message: "Movie not found." });
      }
      movie.castDetails = castDetails || movie.castDetails;
      movie.crewDetails = crewDetails || movie.crewDetails;
      await movie.save();
      res.status(200).json({ message: "Details added successfully.", movie });
    } catch (error) {
      res.status(500).json({ message: "Error adding details.", error });
    }

  },
  
  editMovie: async (req, res) => {
    try {
      const { id } = req.params;
      const { MovieName, type, duration, censorship, language, showTimings, TicketPrice } = req.body;

      const movie = await Movie.findById(id);
      if (!movie) {
        return res.status(404).json({ message: "Movie not found." });
      }
      movie.MovieName = MovieName || movie.MovieName;
      movie.type = type || movie.type;
      movie.duration = duration || movie.duration;
      movie.censorship = censorship || movie.censorship;
      movie.language = language || movie.language;
      movie.showTimings = showTimings || movie.showTimings;
      movie.TicketPrice = TicketPrice || movie.TicketPrice;

      await movie.save();
      res.status(200).json({ message: "Movie updated successfully.", movie });
    } catch (error) {
      res.status(500).json({ message: "Error editing movie.", error });
    }
  },
  getAllMovies: async (req, res) => {
    try {
      const movies = await Movie.find().populate("showTimings.screenId");
      res.status(200).json(movies);
    } catch (error) {
      res.status(500).json({ message: "Error fetching movies.", error });
    }
  },
  getMoviesByScreen: async (req, res) => {
    try {
      const { screenId } = req.params;
      const movies = await Movie.find({ "showTimings.screenId": screenId });
      res.status(200).json(movies);
    } catch (error) {
      res.status(500).json({ message: "Error fetching movies for screen.", error });
    }
  },
};
