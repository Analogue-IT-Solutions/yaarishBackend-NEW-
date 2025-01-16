const mongoose = require("mongoose");

const SeatSchema = new mongoose.Schema({
  screenId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Screen",
    required: true,
  },
  seatType: {
    type: String,
    enum: ["Recliner", "Balcony", "Regular"], 
    required: true,
  },
  row: {
    type: String, 
    required: true,
  },
  column: {
    type: Number, 
    required: true,
  },
  seatNumber: {
    type: String, 
    required: true,
  },
  isAvailable: {
    type: Boolean,
    default: true, 
  },
  price: {
    type: Number, 
  },
});


const Seat = mongoose.model('Seat', SeatSchema);

module.exports = Seat;
