const mongoose = require("mongoose");
const SeatSchema = require('../beat the box/seat');  

const SeatLayoutSchema = new mongoose.Schema({
  screenId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Screen",
    required: true,
  },
  layout_status: {
    type: Boolean, 
    required: false, 
    default: false
  },
  seatLayout: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Seat',  
  }],
});

module.exports = mongoose.model("SeatLayout", SeatLayoutSchema);
