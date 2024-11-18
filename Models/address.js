const mongoose = require('mongoose');

const AddressSchema = new mongoose.Schema({
    street: {
        type: String,
        required: false
    },
    city: {
        type: String,
        required: false
    },
    state: {
        type: String,
        required: false
    },
    postalCode: {
        type: String,
        required: false
    },
    country: {
        type: String,
        required: false
    },
    latitude : {
        type : String,
        required : false
    },

    longitude : {
        type : String,
        required : false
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
