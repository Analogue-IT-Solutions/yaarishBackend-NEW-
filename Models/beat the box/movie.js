const mongoose = require('mongoose');


const MovieSchema = new mongoose.Schema({
  movieName: { type: String, required: true }, 
  moviePoster: {type: String, required: false},
  movieType: { type: String, required: true }, 
  duration: { type: String, required: true }, 
  censorship: { type: String, required: true }, 
  language: { type: String, required: true }, 
  cast: [{ type: mongoose.Schema.Types.ObjectId, ref: 'CastAndCrew' }],
  crew: [{ type: mongoose.Schema.Types.ObjectId, ref: 'CastAndCrew' }],
  castName: [{type: String, required: false}],
  nameInMovie: [{type: String, required: false}],
  crewName: [{type : String, requird: false}],
  designation: [{type: String, required: false}],

});

const Movie = mongoose.model('Movie', MovieSchema);

module.exports = Movie;
