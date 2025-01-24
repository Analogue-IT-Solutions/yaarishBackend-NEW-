const mongoose = require('mongoose');
const movieTheater = require('./movieTheater');

const ticketSchema = new mongoose.Schema({
    TicketId: {type: String, required: false},
    date: {type: Date, required: false},
    Price: {type: String, required: false},
    SeatNo : {type: String, required: false},
    TicketStatus: {type: String, required: false, default: 'pending'},
    movie: {type: mongoose.Schema.Types.ObjectId, ref: 'Movie'},
    movieName: {type: String, required: false},
    movieType: {type: String, required: false},
    movieLanguage: {type: String, required: false},
    movieImage: {type: String, required: false},
    show: {type: mongoose.Schema.Types.ObjectId, ref: 'Show'},
    showTime: {type: String, required: false},
    date: {type: mongoose.Schema.Types.ObjectId, ref: 'datesAndShows'},
    dateAndTime: {type: String, required: false},
    screen: {type: mongoose.Schema.Types.ObjectId, ref: 'Screen'},
    screenName: {type: String, required: false},
    movieTheater: {type: mongoose.Schema.Types.ObjectId, ref: 'MovieTheater'},
    movieTheaterName: {type: String, required: false},
    location: {type: String, required: false},


});

const Ticket = mongoose.model('Ticket', ticketSchema);

module.exports = Ticket;