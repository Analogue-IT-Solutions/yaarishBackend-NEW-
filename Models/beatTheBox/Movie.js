const mongoose = require('mongoose');


const MovieSchema = new mongoose.Schema({
  movieName: { type: String, required: false }, 
  moviePoster: {type: String, required: false},
  movieType: { type: String, required: false }, 
  duration: { type: String, required: false }, 
  censorship: { type: String, required: false }, 
  language: { type: String, required: false }, 
  status: {type: String, required: false, default: "Active"},
  cast: [
    {
      castId: { type: mongoose.Schema.Types.ObjectId, ref: 'CastAndCrew' }, 
      originalName: { type: String, required: false }, 
      nameInMovie: { type: String, required: false }, 
      castPhoto: { type: String, required: false }, 
    },
  ],
  crew: [
    {
      crewId: { type: mongoose.Schema.Types.ObjectId, ref: 'CastAndCrew' }, 
      originalName: { type: String, required: false },
      designation: { type: String, required: false }, 
      crewPhoto: { type: String, required: false }, 
    },
  ]

});

const Movie = mongoose.model('Movie', MovieSchema);

module.exports = Movie;
