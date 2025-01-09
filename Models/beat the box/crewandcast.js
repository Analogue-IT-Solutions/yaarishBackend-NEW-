const mongoose = require("mongoose");

const crewAndcast = new mongoose.Schema({

    cast: [
        {
          originalName: { type: String, required: false },
          nameInMovie: { type: String, required: false },
          castPhoto: { type: String, required: false },
        }
      ],
  
      crew: [
        {
          originalName: { type: String, required: false },
          designation: { type: String, required: false },
          crewPhone: {type: String, required : false}
          
  
        }
      ],
      

},
{ timestamps: true }
);

module.exports = mongoose.model("crewAndcast", crewAndcastSchema);