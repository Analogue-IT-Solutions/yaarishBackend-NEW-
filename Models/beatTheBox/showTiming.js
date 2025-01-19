const mongoose = require("mongoose");

const ShowSchema = new mongoose.Schema({
  showName: { type: String, required: true }, //show name
  showTime: { type: String, required: true }, //show time
  screenId: { type: mongoose.Schema.Types.ObjectId, ref: "Screen", required: true }
}, {
  timestamps: true
});

const Show = mongoose.model('Show', ShowSchema);

module.exports = Show;