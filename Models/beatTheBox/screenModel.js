const mongoose = require("mongoose");

const screenSchema = new mongoose.Schema({
  screenName: { type: String, required: true },
  status: { type: String, required: false, default: 'Active' },
  movieTheater: { type: mongoose.Schema.Types.ObjectId, required: false, ref: 'MovieTheater', },
  seatLayoutStatus: { type: Boolean, required: false, default: false },
  status: {type: String, required: false, default: 'Active'},
}, { timestamps: true });

const Screen = mongoose.model('Screen', screenSchema);

module.exports = Screen;