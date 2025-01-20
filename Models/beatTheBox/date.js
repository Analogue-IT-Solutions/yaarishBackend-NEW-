const mongoose = require('mongoose');

const DateSchema = new mongoose.Schema({
    movie: {type: mongoose.Schema.Types.ObjectId, ref: 'Movie' },
    showTimings: [{type: mongoose.Schema.Types.ObjectId, ref: 'Show' }],
    gapShows: {type : String, required: false},
    dateSlots: { type: Date, required: false },
    screen: { type: mongoose.Schema.Types.ObjectId, ref: 'Screen', required: true },
    movieName : {type: String, required: false},
    language: {type: String, required: false},   

});

const TimeSlots = mongoose.model('TimeSlots', DateSchema);

module.exports = TimeSlots;
9