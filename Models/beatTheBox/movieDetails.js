const mongoose = require('mongoose');

const MovieDetailsSchema = new mongoose.Schema({
    theaterName: { type: String, required: true },
    location: { type: mongoose.Schema.Types.ObjectId, ref: 'City', required: true },
    Area: { type: String, required: true },
    Address: { type: String, required: true },
    latitude: {type: String, required: true},
    longitude: {type: String, required: true},
    // Screens: { type: Number, required: true },
    theaterLogo: { type: String, required: false, default: "" },
    status: { type: String, default: 'Active' },
});

const MovieDetails = mongoose.model('MovieDetails', MovieDetailsSchema);

module.exports = MovieDetails;