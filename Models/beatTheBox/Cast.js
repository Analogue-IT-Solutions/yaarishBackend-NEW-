const mongoose = require('mongoose');

const CastAndCrewSchema = new mongoose.Schema({
  cast: [
    {
      originalName: [{ type: String, required: false }], 
      nameInMovie: [{ type: String, required: false }],
      castPhoto: [{type: String, required: false}],

    },
  ],
  crew: [
    {
      originalName: [{ type: String, required: false }], 
      designation: [{ type: String, required: false }],
      crewPhoto: [{type: String, required: false}],
    },
  ],
});

const CastAndCrew = mongoose.model('CastAndCrew', CastAndCrewSchema);

module.exports = CastAndCrew;
