const mongoose = require('mongoose');


const MovieSchema = new mongoose.Schema({
  movieName: { type: String, required: true }, 
  moviePoster: {type: String, required: false},
  movieType: { type: String, required: true }, 
  duration: { type: String, required: true }, 
  censorship: { type: String, required: true }, 
  language: { type: String, required: true }, 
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
