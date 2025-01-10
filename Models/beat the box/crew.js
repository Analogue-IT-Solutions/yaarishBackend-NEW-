const mongoose = require("mongoose");

const crewschema = new mongoose.Schema({
    crew: 
        {
          originalname: { type: String, required: false },
          designation: { type: String, required: false },
          crewPhoto: {type: String, required : false}
          
  
        }
      
},
{ timestamps: true }
);

module.exports = mongoose.model("crew", crewschema);