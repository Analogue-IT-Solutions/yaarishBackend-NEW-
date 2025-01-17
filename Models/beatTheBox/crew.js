const mongoose = require('mongoose');

const CrewSchema = new mongoose.Schema({
  crew: [
    {
      originalName: { type: String, required: true },
      designation: { type: String, required: true },
      crewPhoto: { type: String, required: true },
    },
  ],
});

const Crew = mongoose.model('Crew', CrewSchema);

module.exports = Crew;
