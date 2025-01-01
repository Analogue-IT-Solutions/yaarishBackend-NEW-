const mongoose = require("mongoose");

const movieSchema = new mongoose.Schema(
  {
    MovieName: { type: String, required: true },
    type: { type: String, required: true },
    duration: { type: Number, required: true },
    censorship: {
      type: String,
      enum: ["13+", "16+", "18+"], 
      required: true,
    },

    TicketPrice: { type: Number, required: true },
    language: { type: String, required: true }, 
    showTimings: [
      {
        screenId: { type: mongoose.Schema.Types.ObjectId, ref: "Screen", required: true },
        date: { type: Date, required: false, default: "" },
        time: { type: String, required: false, default: "" },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Movie", movieSchema);
