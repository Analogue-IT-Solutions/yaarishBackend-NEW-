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
  
  
}, { timestamps: true });


const Screen = mongoose.model('Screen', screenSchema);

module.exports = Screen;
