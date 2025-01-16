const mongoose = require('mongoose');

const DateSchema = new mongoose.Schema({
    movie: {type: mongoose.Schema.Types.ObjectId, ref: 'Movie' },
    showTimings: {type: mongoose.Schema.Types.ObjectId, ref: 'Show' },
    gapShows: {type : String, required: false},
    dateSlots: [{type: Date.now, required: false}],
    screen: { type: mongoose.Schema.Types.ObjectId, ref: 'Screen', required: true },
    movieName : {type: String, required: false},
    movieDuration : {type: String, required: false},
    movieGenre : {type: String, required: false},
    

});

const Date = mongoose.model('Date', DateSchema);

module.exports = Date;
