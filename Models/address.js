const mongoose = require('mongoose');

const AddressSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false
    },
    address: {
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
    },


    serviceProviderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false }
    


},{
    timestamps: true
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
