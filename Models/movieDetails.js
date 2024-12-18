const mongoose = require('mongoose');

const MovieDetailsSchema = new mongoose.Schema({
    theaterName: { 
        type: String, 
        required: true 
    },
    Location: { 
        type: String, 
        required: true 
    },
    Area: { 
        type: String, 
        required: true 
    },
    Address: { 
        type: String, 
        required: true 
    },
    Screens: { 
        type: Number, 
        required: true 
    },
    Movie_Details: { 
        type: Boolean, 
        required: true, 
        default: false 
    },

    theaterLogo: {
        type: String,
        required: false
    },
    status: { 
        type: String, 
        default: 'Active' 
    },

    Movie_Details : { type: Boolean, required: true, default: false },
});

const MovieDetails = mongoose.model('MovieDetails', MovieDetailsSchema);

module.exports = MovieDetails;
