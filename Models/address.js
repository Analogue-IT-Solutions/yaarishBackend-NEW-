const mongoose = require('mongoose');

const AddressSchema = new mongoose.Schema({
    street: {
        type: String,
        required: true
    },
    city: {
        type: String,
        required: true
    },
    state: {
        type: String,
        required: true
    },
    postalCode: {
        type: String,
        required: true
    },
    country: {
        type: String,
        required: true
    },
    latitude : {
        type : String,
        required : true
    },

    longitude : {
        type : String,
        required : true
    }
});

// AddressSchema.virtual('user', {
//     ref: 'User', 
//     localField: 'userId', 
//     foreignField: '_id', 
// });

AddressSchema.set('toJSON', { virtuals: true });
AddressSchema.set('toObject', { virtuals: true });

const Address = mongoose.model('Address', AddressSchema);

module.exports = Address;
