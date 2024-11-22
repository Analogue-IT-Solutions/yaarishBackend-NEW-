const Booking = require('../../Models/booking');

const SelectedCategory = require('../../Models/selectedCategory');
const jwt = require("jsonwebtoken");
const BookingDate = require('../../Models/date.Model');
const Time = require('../../Models/timeModel');
const Service = require('../../Models/Service');
const Category = require('../../Models/categoriesModel');
const User = require('../../Models/userModel');
const Address = require('../../Models/address');
const moment = require('moment');

const mongoose = require('mongoose');

module.exports = {



    createBooking: async (req, res) => {
        try {

            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const userId = decoded.id;

            const { serviceId, categoryId, timeId, status, paymentStatus, addressId, serviceMenCount, date, TotalAmount } = req.body;
           

            if (!userId) {
                return res.status(401).json({ message: 'Unauthorized: userId not found in token.' });
            }

            const parsedServiceIds = Array.isArray(serviceId) ? serviceId : [serviceId];

            const validStatuses = ['pending', 'accepted', 'declined'];
            if (status && !validStatuses.includes(status)) {
                return res.status(400).json({ message: 'Invalid status value.' });
            }

            if (!Array.isArray(parsedServiceIds) || parsedServiceIds.length === 0) {
                return res.status(400).json({ message: 'serviceId must be a non-empty array or a single valid ID.' });
            }

            const invalidServiceIds = parsedServiceIds.filter(id => !mongoose.Types.ObjectId.isValid(id));
            if (invalidServiceIds.length > 0) {
                return res.status(400).json({ message: `Invalid service ID(s): ${invalidServiceIds.join(', ')}` });
            }

            const services = await Service.find({ '_id': { $in: parsedServiceIds } });
            const foundServiceIds = services.map(service => service._id.toString());
            const notFoundServiceIds = parsedServiceIds.filter(id => !foundServiceIds.includes(id));
            if (notFoundServiceIds.length > 0) {
                return res.status(404).json({ message: `Service(s) not found for ID(s): ${notFoundServiceIds.join(', ')}` });
            }

            const bookingCategory = await Category.findById(categoryId);
            if (!bookingCategory) {
                return res.status(404).json({ message: 'Category not found' });
            }

            const address = await Address.findById(addressId);
            if (!address) {
                return res.status(404).json({ message: 'Address not found' });
            }

            if (!date) {
                return res.status(400).json({ message: 'Date is required.' });
            }

            if (!TotalAmount) {
                return res.status(400).json({ message: 'Total amount is required.' });
            }

            let bookingDate = await BookingDate.findOne({ date: date });
            if (!bookingDate) {
                const newDate = new BookingDate({ date: date });
                bookingDate = await newDate.save();
            }

            const booking = await Booking.create({
                userId: new mongoose.Types.ObjectId(userId),
                serviceId: parsedServiceIds.map(id => new mongoose.Types.ObjectId(id)),
                categoryId: new mongoose.Types.ObjectId(categoryId),
                timeId: new mongoose.Types.ObjectId(timeId),
                addressId: new mongoose.Types.ObjectId(addressId),
                status: status || 'pending',
                paymentStatus: paymentStatus || 'pending',
                serviceMenCount,
                date: bookingDate._id,
                TotalAmount
            });

            const populatedBooking = await Booking.findById(booking._id)
                .populate({
                    path: 'serviceId',
                    select: 'name icon'
                })
                .populate({
                    path: 'categoryId',
                    select: 'name'
                })
                .populate({
                    path: 'timeId',
                    select: 'time'
                })
                .populate({
                    path: 'addressId',
                    select: 'street city state zip'
                })
                .populate({
                    path: 'date',
                    select: 'date'
                });

            let formattedDate = null;
            if (populatedBooking.date) {
                formattedDate = populatedBooking.date.date.toISOString().split('T')[0];
            }

            await booking.save();
            return res.status(201).json({
                message: 'Booking created successfully',
                booking: [
                    {
                        userId: userId,
                        details: {
                            ...populatedBooking.toObject(),
                            date: formattedDate,
                            serviceMenCount,
                            TotalAmount
                        }
                    }
                ]
            });

        } catch (error) {
            console.error('Error creating booking:', error);

            if (error instanceof mongoose.Error.ValidationError) {
                return res.status(400).json({ message: 'Validation error', error });
            }
           return res.status(500).json({ message: 'Error creating booking', error });
        }
    },








    getBookings: async (req, res) => {
        try {
            const bookings = await Booking.find()
                .populate({ path: 'serviceId', select: 'name description price' })
                .populate({ path: 'serviceProviderId', select: 'name contact status' })
                .populate({ path: '_id', select: 'date' })
                .populate({ path: '_id', select: 'time' });


            if (!bookings || bookings.length === 0) {
                return res.status(404).json({ message: 'No bookings found' });
            }


           return res.status(200).json(bookings);
        } catch (error) {
            console.error('Error fetching bookings:', error);
            res.status(500).json({ message: 'Error fetching bookings', error: error.message });
        }
    },

    cancelBooking: async (req, res) => {
        try {
            const { bookingId } = req.params;
    
            const booking = await Booking.findById(bookingId).populate('timeId').populate('date');
            if (!booking) {
                return res.status(404).json({ message: 'Booking not found' });
            }
    
            if (booking.status === 'canceled') {
                return res.status(400).json({ message: 'Booking is already canceled' });
            }
    
            if (!booking.timeId || !booking.timeId.time) {
                return res.status(400).json({
                    message: 'Booking time is not defined, cannot proceed with cancellation checks.'
                });
            }
    
            if (!booking.date) {
                return res.status(400).json({
                    message: 'Booking date is not defined, cannot proceed with cancellation checks.'
                });
            }
    
            const currentTime = new Date();
            console.log('Current Time:', currentTime);
    
            // Add 2 hours to the current time to define the cancel threshold
            const cancelThreshold = new Date(currentTime.getTime() + 120 * 60 * 1000);  // 2 hours later
            console.log('Cancel Threshold:', cancelThreshold);
    
            const bookingDateTime = new Date(booking.date.date);
            const [hour, minute] = booking.timeId.time.split(':').map(Number);
    
            bookingDateTime.setHours(hour);
            bookingDateTime.setMinutes(minute);
            console.log('Booking Date and Time:', bookingDateTime);
    
            // Compare booking time with cancel threshold
            if (bookingDateTime <= cancelThreshold) {
                return res.status(400).json({
                    message: 'Booking cannot be canceled within 2 hours of the scheduled time.',
                });
            }
    
            // Proceed with cancellation
            booking.status = 'canceled';
            await booking.save();
    
            return res.status(200).json({
                message: 'Booking has been canceled successfully',
                booking,
            });
        } catch (error) {
            console.error('Error canceling booking:', error);
            return res.status(500).json({ message: 'Error canceling booking', error: error.message });
        }
    }
    ,


    getdeclinedBookings: async (req, res) => {
        try {
            const declinedBookings = await Booking.find({ status: 'declined' })
                .populate({
                    path: 'timeId',
                    select: 'time'
                })
                .populate({
                    path: 'serviceId',
                    select: 'name icon'
                })
                .populate({
                    path: 'serviceProviderId',
                    select: 'name status'
                })
                .populate({
                    path: 'date',
                    select: 'date'
                })
                .exec();

            if (!declinedBookings.length) {
                return res.status(404).json({
                    success: false,
                    message: 'No declined bookings found'
                });
            }

            const response = {
                success: true,
                totalDeclinedBookings: declinedBookings.length,
                declinedBookings: declinedBookings.map(booking => ({
                    bookingId: booking._id,
                    userId: booking.userId,
                    serviceProviderId: booking.serviceProviderId,
                    serviceId: booking.serviceId,
                    status: booking.status,
                    date: moment(booking.date.date).format('DD-MM-YYYY'),
                    time: booking.timeId ? booking.timeId.time : 'N/A',
                    icon_path: booking.icon_path,
                    serviceMenCount: booking.serviceMenCount
                }))
            };

           return res.status(200).json(response);
        } catch (error) {
            console.error('Error fetching declined bookings:', error);
            return res.status(500).json({
                success: false,
                message: 'Error fetching declined bookings',
                error: error.message
            });
        }
    },



    getTodaysBookings: async (req, res) => {
        try {

            const today = moment().startOf('day').toDate();
            const endOfDay = moment().endOf('day').toDate();


            const bookingDates = await BookingDate.find({
                date: { $gte: today, $lte: endOfDay }
            });

            if (bookingDates.length === 0) {
                return res.status(200).json({
                    success: true,
                    message: "No bookings found for today.",
                    data: []
                });
            }

           
            const bookings = await Booking.find({
                date: { $in: bookingDates.map(bookingDate => bookingDate._id) }
            })
                .populate({
                    path: 'timeId',
                    select: 'time'
                })
                .populate({
                    path: 'serviceId',
                    select: 'name icon'
                })
                .populate({
                    path: 'serviceProviderId',
                    select: 'name status'
                })
                .exec();

            const response = {
                success: true,
                date: moment().format('DD-MM-YYYY'),
                totalBookings: bookings.length,
                bookings: bookings
            };

            return res.status(200).json(response);
        } catch (error) {
            console.error("Error fetching today's bookings:", error);
            return res.status(500).json({ success: false, message: 'Internal Server Error' });
        }
    },

    getUpcomingBookings: async (req, res) => {
        try {
            const now = moment();


            const bookings = await Booking.find({
                $or: [
                    {
                        $expr: {
                            $gte: [
                                { $ifNull: [{ $dateFromString: { dateString: "$date.date" } }, new Date()] },
                                now.toDate()
                            ]
                        }
                    },
                    {
                        timeId: { $ne: null },
                        $expr: {
                            $gte: [
                                { $ifNull: [{ $dateFromString: { dateString: "$timeId.time" } }, new Date()] },
                                now.toDate()
                            ]
                        }
                    }
                ]
            })
                .populate('date', 'date')
                .populate('timeId', 'time')
                .populate('serviceId', 'name')
                .populate('serviceProviderId', 'name')
                .exec();

            if (bookings.length === 0) {
                return res.status(200).json({
                    success: true,
                    message: "No upcoming bookings found.",
                    data: [],
                    serviceMenCount: 0
                });
            }

            const uniqueServiceProviders = new Set(
                bookings
                    .filter(booking => booking.serviceProviderId)
                    .map(booking => booking.serviceProviderId._id)
            );
            const serviceMenCount = uniqueServiceProviders.size;


            const formattedBookings = bookings.map(booking => ({
                _id: booking._id,
                time: booking.timeId ? booking.timeId.time : null,
                serviceId: booking.serviceId.map(service => ({ _id: service._id, name: service.name })),
                categoryId: booking.categoryId ? { _id: booking.categoryId._id, name: booking.categoryId.name } : null,
                addressId: booking.addressId ? {
                    _id: booking.addressId._id,
                    street: booking.addressId.street,
                    city: booking.addressId.city,
                    state: booking.addressId.state
                } : null,
                status: booking.status,
                date: booking.date && booking.date.date ? moment(booking.date.date).format('YYYY-MM-DD') : null,
                paymentStatus: booking.paymentStatus,
                icon_path: booking.icon_path,
                serviceMenCount: serviceMenCount,
                id: booking._id
            }));


            const response = {
                success: true,
                message: "Upcoming bookings retrieved successfully",
                bookings: formattedBookings
            };

            return res.status(200).json(response);

        } catch (error) {
            console.error("Error fetching upcoming bookings:", error);
            return res.status(500).json({ success: false, message: 'Internal Server Error' });
        }
    },





    acceptBooking: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const loggedInUserId = decoded.id;

            const { bookingId } = req.params;
            const { status } = req.body;

            const validStatuses = ['accepted', 'declined'];
            if (!validStatuses.includes(status)) {
                return res.status(400).json({ message: 'Invalid status value. Allowed values: accepted, declined.' });
            }

            const booking = await Booking.findById(bookingId);
            if (!booking) {
                return res.status(404).json({ message: 'Booking not found.' });
            }

            if (booking.serviceProviderId && booking.serviceProviderId.toString() !== loggedInUserId) {
                return res.status(403).json({ message: 'Unauthorized to modify this booking.' });
            }

            const serviceProvider = await User.findById(loggedInUserId);
            if (!serviceProvider) {
                return res.status(404).json({ message: 'Service provider not found.' });
            }

            booking.status = status;

            if (status === 'accepted') {
                booking.serviceProviderId = serviceProvider._id;
                booking.serviceProviderPhone = serviceProvider.phone;
                serviceProvider.status = 'accepted';
                await serviceProvider.save();
            }

            await booking.save();

            return res.status(200).json({
                message: `Booking ${status} successfully by the service provider.`,
                booking
            });
        } catch (error) {
            console.error('Error in acceptBooking:', error);
            return res.status(500).json({ message: 'Server error', error: error.message });
        }
    },

    getAcceptedBookings: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const loggedInUserId = decoded.id;
    
            
            const acceptedBookings = await Booking.find({
                status: 'accepted',
                serviceProviderId: loggedInUserId
            }).populate('serviceProviderId', 'name phone'); 
    
            
            if (acceptedBookings.length === 0) {
                return res.status(404).json({
                    message: 'No accepted bookings found for this service provider.',
                    data: []
                });
            }
    
            
            const response = acceptedBookings.map(booking => ({
                bookingId: booking._id,
                serviceDetails: booking.serviceDetails, 
                date: booking.date,
                time: booking.time, 
                customerName: booking.customerName, 
                serviceProvider: {
                    name: booking.serviceProviderId.name,
                    phone: booking.serviceProviderId.phone
                },
                status: booking.status
            }));
    
            return res.status(200).json({
                message: 'Accepted bookings fetched successfully.',
                data: response
            });
        } catch (error) {
            console.error('Error in getAcceptedBookings:', error);
            return res.status(500).json({
                message: 'Server error',
                error: error.message
            });
        }
    },
    

    // getServiceProviderDetails: async (req, res) => {
    //     try {
    //         // Extract the token and decode it to get the userId
    //         const token = req.headers.authorization.split(' ')[1];
    //         const decoded = jwt.verify(token, process.env.JWT_SECRET);
    //         const userId = decoded.id; // Extract userId from the token
    
    //         // Query the Booking model to get all bookings for the user
    //         const userBookings = await Booking.find({ userId })
    //             .populate('serviceProviderId', 'name phone') // Populate service provider details
    //             .populate('serviceId', 'name') 
    //             .populate('categoryId', 'name') 
    //             .populate('addressId', 'address') 
    //             .lean(); 
    
    //         if (!userBookings || userBookings.length === 0) {
    //             return res.status(404).json({ message: 'No bookings found for this user.' });
    //         }
    
            
    //         const formattedBookings = userBookings.map(booking => ({
    //             bookingId: booking._id,
    //             status: booking.status,
    //             paymentStatus: booking.paymentStatus,
    //             totalAmount: booking.TotalAmount,
    //             serviceProvider: booking.serviceProviderId
    //                 ? {
    //                     name: booking.serviceProviderId.name,
    //                     phone: booking.serviceProviderId.phone,
    //                 }
    //                 : null,
    //             serviceDetails: booking.serviceId,
    //             category: booking.categoryId,
    //             address: booking.addressId,
    //             date: booking.date,
    //             time: booking.time,
    //         }));
    
            
    //         return res.status(200).json({
    //             message: 'Bookings retrieved successfully.',
    //             bookings: formattedBookings,
    //         });
    //     } catch (error) {
    //         console.error('Error in getUserBookings:', error);
    //         return res.status(500).json({ message: 'Server error', error: error.message });
    //     }
    // }
    
    // ,
    



    declineBooking: async (req, res) => {
        try {
            const { bookingId } = req.params;

            const booking = await Booking.findById(bookingId);


            if (!booking) {
                return res.status(404).json({ message: 'Booking not found.' });
            }


            booking.status = 'declined';
            await booking.save();

            return res.status(200).json({
                success: true,
                message: 'Booking declined successfully.',
                booking
            });
        } catch (error) {
            console.error('Error declining booking:', error);
            return res.status(500).json({ success: false, message: 'Error declining booking.' });
        }
    },

    getServiceProviderBookings: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const serviceProviderId = decoded.id;

            const bookings = await Booking.find({ serviceProviderId })
                .populate({ path: 'serviceId', select: 'name description price' })
                .populate({
                    path: 'serviceProviderId',
                    select: 'name contact status',
                    model: 'User'
                })
                .populate({
                    path: 'addressId',
                    select: 'street city state postalCode country'
                })
                .populate({
                    path: 'timeId',
                    select: 'time'
                })
                .select('date timeId status icon addressId');

            const filteredBookings = bookings.filter(booking => booking.addressId !== null);

            if (!filteredBookings || filteredBookings.length === 0) {
                return res.status(404).json({ message: 'No bookings found for this service provider with valid addresses.' });
            }

            return res.status(200).json({ booking: filteredBookings });

        } catch (error) {
            console.error('Error fetching bookings for service provider:', error);
            return res.status(500).json({ message: 'Error fetching bookings', error: error.message });
        }
    },
    getBookingHistory: async (req, res) => {
        try {
            const bookings = await Booking.find()
                .populate({
                    path: 'serviceId',
                    select: 'name description price'
                })
                .populate({
                    path: 'serviceProviderId',
                    select: 'name contact status'
                })
                .populate({
                    path: 'timeId',
                    select: 'time -_id'  // Only select the 'time' field and exclude '_id'
                })
                .populate({
                    path: 'date',  // Changed from 'BookingDate' to 'date' as per your schema
                    select: 'date -_id'  // Only select the 'date' field and exclude '_id'
                });
    
            if (!bookings || bookings.length === 0) {
                return res.status(404).json({ message: 'No bookings found' });
            }
    
            // Filter active and canceled bookings
            const activeBookings = bookings.filter(booking => booking.status !== 'canceled');
            const canceledBookings = bookings.filter(booking => booking.status === 'canceled');
    
            // Prepare the booking history response
            const bookingHistory = {
                activeBookings,
                canceledBookings,
            };
    
            return res.status(200).json(bookingHistory);
        } catch (error) {
            console.error('Error fetching booking history:', error);
            return res.status(500).json({ message: 'Error fetching booking history', error: error.message });
        }
    },
    

    getBookingById: async (req, res) => {
        try {
            const { bookingId } = req.params;
    
            
            if (!mongoose.Types.ObjectId.isValid(bookingId)) {
                return res.status(400).json({ message: 'Invalid booking ID.' });
            }
    
            
            const booking = await Booking.findById(bookingId)
                .populate({
                    path: 'serviceId',
                    select: 'name icon'
                })
                .populate({
                    path: 'categoryId',
                    select: 'name'
                })
                .populate({
                    path: 'timeId',
                    select: 'time'
                })
                .populate({
                    path: 'addressId',
                    select: 'address latitude longitude'
                })
                .populate({
                    path: 'date',
                    select: 'date'
                })
                .populate({
                    path: 'serviceProviderId',
                    select: 'name email phone photo'
                });
    
            if (!booking) {
                return res.status(404).json({ message: 'Booking not found.' });
            }
    
          
            let formattedDate = null;
            if (booking.date) {
                formattedDate = booking.date.date.toISOString().split('T')[0];
            }
    
            
            let serviceProvider = [];
        if (booking.serviceProviderId) {
            serviceProvider = [{
                ...booking.serviceProviderId.toObject(),
                phone: booking.serviceProviderId.phone.toString()
            }];
        }

        return res.status(200).json({
            message: 'Booking retrieved successfully',
            booking: {
                ...booking.toObject(),
                date: formattedDate,
                serviceProviderId: serviceProvider 
            }
        });
    
        } catch (error) {
            console.error('Error retrieving booking:', error);
            return res.status(500).json({ message: 'Error retrieving booking', error });
        }
    },


    getBookingofServiceProviderById: async (req, res) => {
        try {
            const { bookingId } = req.params;
            const userId = req.user._id;

            if (!mongoose.Types.ObjectId.isValid(bookingId)) {
                return res.status(400).json({ message: 'Invalid booking ID.' });
            }

            const booking = await Booking.findOne({
                _id: bookingId,
                userId: userId
            })
                .populate({
                    path: 'serviceId',
                    select: 'name icon'
                })
                .populate({
                    path: 'categoryId',
                    select: 'name'
                })
                .populate({
                    path: 'timeId',
                    select: 'time'
                })
                .populate({
                    path: 'addressId',
                    select: 'street city state zip'
                })
                .populate({
                    path: 'date',
                    select: 'date'
                });

            if (!booking) {
                return res.status(404).json({ message: 'Booking not found or not accessible by this service provider.' });
            }

            let formattedDate = null;
            if (booking.date) {
                formattedDate = booking.date.date.toISOString().split('T')[0];
            }

            return res.status(200).json({
                message: 'Booking retrieved successfully',
                booking: {
                    ...booking.toObject(),
                    date: formattedDate
                }
            });
        } catch (error) {
            console.error('Error retrieving booking:', error);
            return res.status(500).json({ message: 'Error retrieving booking', error });
        }
    },


    getBookings: async (req, res) => {
        try {
            const bookings = await Booking.find({})
                .populate('userId')
                .populate('serviceId', 'name icon')
                .populate('categoryId', 'name')
                .populate('addressId', 'street city state zip')
                .populate('serviceProviderId', 'name')
                .populate('time', 'time')
                .populate('date', 'date');

            if (!bookings || bookings.length === 0) {
                return res.status(404).json({ message: 'No bookings found' });
            }

            return res.status(200).json({
                message: 'Bookings fetched successfully',
                bookings
            });
        } catch (error) {
            console.error('Error fetching all bookings:', error);
            return res.status(500).json({
                message: 'Error fetching bookings',
                error: error.message
            });
        }
    },

    completeBooking: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const userId = decoded.id;

            const { bookingId } = req.params;
            const { status } = req.body;

            const validStatuses = ['completed'];

            if (!validStatuses.includes(status)) {
                return res.status(400).json({ message: 'Invalid status value.' });
            }

            const booking = await Booking.findById(bookingId);
            if (!booking) {
                return res.status(404).json({ message: 'Booking not found.' });
            }

            if (!booking.serviceProviderId) {
                return res.status(400).json({ message: 'Booking does not have a service provider assigned.' });
            }

            if (booking.serviceProviderId.toString() !== userId) {
                return res.status(403).json({ message: 'You are not authorized to complete this booking.' });
            }

            if (booking.status === 'completed') {
                return res.status(400).json({ message: 'Booking is already completed.' });
            }

            booking.status = 'completed';

            await booking.save();

            return res.status(200).json({
                message: 'Booking completed successfully.',
                booking
            });
        } catch (error) {
            console.error('Error in completeBooking:', error);
            return res.status(500).json({ message: 'Server error', error: error.message });
        }
    },

    getAllCompletedBookings: async (req, res) => {
        try {
            const completedBookings = await Booking.find({ status: 'completed' })
                .populate('serviceProviderId', 'name email')
                .populate('userId', 'name email')
                .populate('serviceId', 'name')
                .populate('categoryId', 'name')
                .populate('addressId', 'street city state zip')
                .populate('date', 'date');

            if (completedBookings.length === 0) {
                return res.status(404).json({ message: 'No completed bookings found.' });
            }

            return res.status(200).json({
                message: 'Completed bookings fetched successfully.',
                bookings: completedBookings
            });
        } catch (error) {
            console.error('Error in getAllCompletedBookings:', error);
            return res.status(500).json({ message: 'Server error', error: error.message });
        }
    }




};


