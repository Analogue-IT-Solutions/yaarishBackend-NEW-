const mongoose = require('mongoose');

const TimeSchema = new mongoose.Schema({
    _id: { type: mongoose.Schema.Types.ObjectId, auto: true },
    time: { 
        type: String,
        required: true
    }
});


TimeSchema.set('toJSON', { virtuals: true });
TimeSchema.set('toObject', { virtuals: true });


const Time = mongoose.model('Time', TimeSchema);

module.exports = Time;
