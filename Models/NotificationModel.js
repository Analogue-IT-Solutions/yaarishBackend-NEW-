const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    Title: {
        type: String,
        required: true,
    },
    Text: {
        type: String,
        required: true,
    },
    image: {
        type: String,
        required: false
    }, additionalData: { type: Object, required: false }
}, {
    timestamps: true
});

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;
