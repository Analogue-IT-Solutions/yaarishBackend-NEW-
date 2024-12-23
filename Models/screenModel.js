const mongoose = require("mongoose");

const screenSchema = new mongoose.Schema({
  screenNumber: {
    type: String,
    required: true,
  },
  movieTheaterId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'MovieTheater', 
  },
  layout: { type: mongoose.Schema.Types.ObjectId, ref: 'SeatLayout', required: true }, 
}, { timestamps: true });


const Screen = mongoose.model('Screen', screenSchema);

module.exports = Screen;
