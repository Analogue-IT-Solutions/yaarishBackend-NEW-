const mongoose = require('mongoose');

const CitySchema = new mongoose.Schema({
 cityName: {type: String, required: false},

});

const city = mongoose.model('city', CitySchema);

module.exports = city;