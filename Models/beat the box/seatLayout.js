const mongoose = require('mongoose');

const seatLayoutSchema = new mongoose.Schema({
  screenId: { type: mongoose.Schema.Types.ObjectId, ref: 'Screen', required: true },
  rows: { type: Number, required: true }, 
  columns: { type: Number, required: true }, 
  rowGaps: [Number], 
  columnGaps: [Number], 
  seats: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Seat' }], 
}, { timestamps: true });

module.exports = mongoose.model('SeatLayout', seatLayoutSchema);
