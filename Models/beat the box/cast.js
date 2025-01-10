const mongoose = require("mongoose");

const crewschema = new mongoose.Schema({

    cast: 
        {
          originalName: { type: String, required: false },
          nameInMovie: { type: String, required: false },
          castPhoto: { type: String, required: false },
        },
      
  
      
      

},
{ timestamps: true }
);

module.exports = mongoose.model("cast", crewschema);