// models/Booking.js
const mongoose = require('mongoose');

const BookingSchema = new mongoose.Schema({
    timeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Time',
        required: false
    },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    serviceId: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Service',
        required: false
    }],
    categoryId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        required: false
    },
    addressId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Address',
        required: true
    },

    status: {
        type: String,
        required: true,
        default: 'pending',
        enum: ['pending', 'accepted', 'declined', 'canceled', 'completed']
    },
    serviceProviderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    date: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'BookingDate',
        required: false
    },

    time: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Time',
    },

    paymentStatus: {
        type: String,
        required: true,
        default: 'pending',
        enum: ['pending', 'accepted', 'declined']
    },

    serviceMenCount: {
        type: String,
        required: false
    },

    TotalAmount: {
        type: String,
        required: false
    },

    serviceProviderPhone: { type: Number },

    icon: {
        type: String,
        required: false
    },


},
    {
        timestamps: true,
        toJSON: { virtuals: true }
    }


);

// BookingSchema.virtual('icon_path').get(function () {
//     return `https://test-bucket-jonnas.s3.ap-south-1.amazonaws.com/${this.icon}`;
// });

BookingSchema.set('toJSON', { virtuals: true });
BookingSchema.set('toObject', { virtuals: true });

BookingSchema.pre('find', function (next) {
    this.populate('userId', 'phone');
    next();
});

const Booking = mongoose.model('Booking', BookingSchema);

module.exports = Booking;