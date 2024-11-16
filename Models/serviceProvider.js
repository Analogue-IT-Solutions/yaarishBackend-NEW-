// models/ServiceProvider.js
const mongoose = require('mongoose');

const ServiceProviderSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    contact: {
        type: String,
        required: true
    },
    icon: {
        type: String,
        required: false 
    }
});


ServiceProviderSchema.virtual('icon_path').get(function() {
    return `https://test-bucket-jonnas.s3.ap-south-1.amazonaws.com/${this.icon}`;
});


ServiceProviderSchema.virtual('bookings', {
    ref: 'Booking',
    localField: '_id',
    foreignField: 'serviceProviderId'
});


ServiceProviderSchema.set('toJSON', { virtuals: true });
ServiceProviderSchema.set('toObject', { virtuals: true });

const ServiceProvider = mongoose.model('ServiceProvider', ServiceProviderSchema);

module.exports = ServiceProvider;
