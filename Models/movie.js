const mongoose = require("mongoose");

const movieSchema = new mongoose.Schema({
  MovieName: { type: String, required: true }, 
  type: { type: String, required: true },
  duration: { type: Number, required: true },
  censorship: { type: String, required: true }, 
  language: { type: String, required: true }, 
  showTimings: [
    {
      screenId: { type: mongoose.Schema.Types.ObjectId, ref: "Screen", required: true },
      date: { type: Date, required: true },
      time: { type: String, required: true }, 
    },
  ],
}, { timestamps: true });

module.exports = mongoose.model("Movie", movieSchema);
