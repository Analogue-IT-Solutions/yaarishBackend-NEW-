const mongoose = require('mongoose');

const ticketOrderSchema = new mongoose.Schema({
    user: {type: mongoose.Schema.Types.ObjectId, ref: 'User'},
    movie: {type: mongoose.Schema.Types.ObjectId, ref: 'Movie'},
    show: {type: mongoose.Schema.Types.ObjectId, ref: 'Show'},
    tickets: [{type: mongoose.Schema.Types.ObjectId, ref: 'Ticket'}],
    price: {type: Number, required: false},
    status: {type: String, required: false, default: 'pending'},
    orderId: {type: String, required: false},
    
});

const TicketOrder = mongoose.model('TicketOrder', ticketOrderSchema);

module.exports = TicketOrder;
