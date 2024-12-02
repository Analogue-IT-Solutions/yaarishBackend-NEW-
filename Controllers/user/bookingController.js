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
const crypto = require('crypto');
const axios = require('axios');
const payuConfig = require('../../Config/payUConfig');


const mongoose = require('mongoose');

module.exports = {



    createBooking: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const userId = decoded.id;

            const {
                serviceId,
                categoryId,
                timeId,
                status,
                addressId,
                serviceMenCount,
                date,
                TotalAmount
            } = req.body;

            if (!userId) {
                return res.status(401).json({ message: 'Unauthorized: userId not found in token.' });
            }

            const userdata = await User.findById(userId).select('email phone name');
            if (!userdata) {
                return res.status(404).json({ message: "User not found" });
            }

            const parsedServiceIds = Array.isArray(serviceId) ? serviceId : [serviceId];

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
                paymentStatus: 'pending',
                serviceMenCount,
                date: bookingDate._id,
                TotalAmount
            });

            return res.status(201).json({
                message: 'Booking created successfully.',
                booking
            });
        } catch (error) {
            console.error('Error creating booking:', error);
            return res.status(500).json({ message: 'Error creating booking', error });
        }
    },


    

    checkoutBooking: async (req, res) => {
        try {
            const { bookingId } = req.body;
    
            if (!bookingId) {
                return res.status(400).json({ message: 'Booking ID is required.' });
            }
    
            if (!mongoose.Types.ObjectId.isValid(bookingId)) {
                return res.status(400).json({ message: 'Invalid Booking ID.' });
            }
    
            const booking = await Booking.findById(bookingId).populate('userId').populate('date');
    
            if (!booking) {
                return res.status(404).json({ message: 'Booking not found.' });
            }
    
            // if (booking.paymentStatus === 'completed') {
            //     return res.status(400).json({ message: 'Payment already completed for this booking.' });
            // }
    
            // booking.paymentStatus = 'completed';
            await booking.save();
    
            return res.status(200).json({
                message: 'Checkout completed successfully.',
                bookingId: booking._id
            });
        } catch (error) {
            console.error('Error processing checkout:', error);
            return res.status(500).json({ message: 'Error processing checkout', error });
        }
    },
    



    initiatePayment: async (req, res) => {
        try {
            const baseUrl = `${req.protocol}://${req.get('host')}`;
            const { bookingId } = req.body;

            // Fetch booking data
            const booking = await Booking.findById(bookingId)
                .populate('serviceId', 'name')
                .populate('userId', 'email phone name');

            if (!booking) {
                return res.status(404).json({ message: 'Booking not found' });
            }


            // if (!booking.userId) {
            //     return res.status(400).json({ message: 'Booking is missing required user or service details.' });
            // }


            // Safeguard against missing values
            const bookingIdStr = booking._id ? booking._id.toString() : 'N/A';
            const totalAmount = booking.TotalAmount || '0';
            const serviceName = booking.serviceId?.name || 'Unknown Service';
            const userId = booking.userId?._id?.toString() || 'N/A';
            const userEmail = booking.userId?.email || 'Unknown Email';
            const userPhone = booking.userId?.phone || 'Unknown Phone';
            const userName = booking.userId?.name || 'Unknown Name';

            // Construct hashString
            const hashString = `${payuConfig.merchantKey}|${bookingIdStr}|${totalAmount}|Booking for ${serviceName}|${userId}|${userEmail}|||||||||||${payuConfig.salt}`;
            const hash = crypto.createHash('sha512').update(hashString).digest('hex');

            const payUData = {
                key: payuConfig.merchantKey,
                txnid: bookingIdStr,
                amount: totalAmount,
                productinfo: `Booking for ${serviceName}`,
                firstname: userName,
                email: userEmail,
                phone: userPhone,
                surl: `${baseUrl}/payment/success`,
                furl: `${baseUrl}/payment/failure`,
                hash: hash,
                service_provider: "payu_paisa"
            };

            return res.status(200).json({
                message: 'Payment initiation data generated.',
                paymentURL: payuConfig.authUrl,
                payUData
            });
        } catch (error) {
            console.error('Error initiating payment:', error);
            return res.status(500).json({ message: 'Error initiating payment', error });
        }
    }
    ,




    handlePaymentSuccess: async (req, res) => {
        try {
            const { status, txnid, amount, hash } = req.body;

            // Find the booking using transaction ID
            const booking = await Booking.findById(txnid);
            if (!booking) {
                return res.status(404).json({ message: 'Booking not found' });
            }

            // Validate the hash
            const hashString = `${payuConfig.merchantKey}|${txnid}|${amount}|Booking for ${booking.serviceId}|${booking.userId}|||||||||||${payuConfig.salt}`;
            const generatedHash = crypto.createHash('sha512').update(hashString).digest('hex');
            if (generatedHash !== hash) {
                return res.status(400).json({ message: 'Hash mismatch' });
            }

            // Update booking status
            if (status === 'success') {
                booking.paymentStatus = 'success';
                booking.status = 'accepted';
                await booking.save();

                return res.status(200).json({
                    message: 'Payment successful',
                    booking,
                });
            } else {
                return res.status(400).json({ message: 'Invalid payment status' });
            }
        } catch (error) {
            console.error('Error in handlePaymentSuccess:', error);
            return res.status(500).json({ message: 'Internal server error', error });
        }
    },

    handlePaymentFailure: async (req, res) => {
        try {
            const { status, txnid, amount, hash } = req.body;

            
            const booking = await Booking.findById(txnid);
            if (!booking) {
                return res.status(404).json({ message: 'Booking not found' });
            }

           
            const hashString = `${payuConfig.merchantKey}|${txnid}|${amount}|Booking for ${booking.serviceId}|${booking.userId}|||||||||||${payuConfig.salt}`;
            const generatedHash = crypto.createHash('sha512').update(hashString).digest('hex');
            if (generatedHash !== hash) {
                return res.status(400).json({ message: 'Hash mismatch' });
            }

        
            if (status === 'failure') {
                booking.paymentStatus = 'failed';
                booking.status = 'declined';
                await booking.save();

                return res.status(200).json({
                    message: 'Payment failed',
                    booking,
                });
            } else {
                return res.status(400).json({ message: 'Invalid payment status' });
            }
        } catch (error) {
            console.error('Error in handlePaymentFailure:', error);
            return res.status(500).json({ message: 'Internal server error', error });
        }
    },








    // getBookings: async (req, res) => {
    //     try {
    //         const bookings = await Booking.find()
    //             .populate({ path: 'serviceId', select: 'name description price' })
    //             .populate({ path: 'serviceProviderId', select: 'name contact status' })
    //             .populate({ path: '_id', select: 'date' })
    //             .populate({ path: '_id', select: 'time' });


    //         if (!bookings || bookings.length === 0) {
    //             return res.status(404).json({ message: 'No bookings found' });
    //         }


    //         return res.status(200).json(bookings);
    //     } catch (error) {
    //         console.error('Error fetching bookings:', error);
    //         res.status(500).json({ message: 'Error fetching bookings', error: error.message });
    //     }
    // },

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
    
            // Validate timeId and date fields
            if (!booking.timeId || !booking.timeId.time) {
                return res.status(400).json({
                    message: 'Booking time is not defined, cannot proceed with cancellation checks.',
                });
            }
    
            if (!booking.date) {
                return res.status(400).json({
                    message: 'Booking date is not defined, cannot proceed with cancellation checks.',
                });
            }
    
            // Current time
            const currentTime = new Date();
    
            // Calculate booking date and time
            const bookingDateTime = new Date(booking.date.date);
            const [hour, minute] = booking.timeId.time.split(':').map(Number);
            bookingDateTime.setHours(hour);
            bookingDateTime.setMinutes(minute);
    
            // Calculate the threshold time (2 hours before the booking time)
            const cancelThreshold = new Date(bookingDateTime.getTime() - 2 * 60 * 60 * 1000);
    
            // Check if booking is too late to cancel
            if (currentTime > cancelThreshold && currentTime <= bookingDateTime) {
                return res.status(400).json({
                    message: 'Booking cannot be canceled within 2 hours of the scheduled time.',
                });
            }
    
    
            // Update booking status to 'canceled'
            booking.status = 'canceled';
            await booking.save();
    
            return res.status(200).json({
                message: 'Booking has been canceled successfully.',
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
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const serviceProviderId = decoded.id;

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
                .populate("date")
                .populate("categoryId")
                .populate({
                    path: 'addressId',
                    select: 'address latitude longitude'
                })
                .populate('userId')
                .exec();

            if (declinedBookings.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'No declined bookings found',
                });
            }

            const formattedBookings = await Promise.all(
                declinedBookings.map(async (booking) => {
                    // console.log(booking.serviceId);
                    const userData = await User.findById(booking.userId._id);
                    return {
                        bookingId: booking._id,
                        time: booking.timeId.time,
                        // userData : {
                        userId: booking.userId._id,
                        userName: userData.name,
                        userPhone: userData.phone,
                        userEmail: userData.email,
                        // },
                        categoryName: booking.categoryId.name,
                        categoryIcon: booking.categoryId.icon,
                        services: booking.serviceId,
                        address: booking.addressId.address,
                        latitude: booking.addressId.latitude,
                        longitude: booking.addressId.longitude,
                        date: moment(booking.date.date).format('YYYY-MM-DD'),
                        status: booking.status,
                    };
                })
            )

            // const formattedBookigs = declinedBookings.map(async (booking) => {
            //     const userData = await User.findById(booking.userId._id)

            //     const newResponse = {
            //         time: booking.timeId.time,
            //         userId: booking.userId._id,
            //         userName: userData.name,
            //         userPhone: userData.phone,
            //         userEmail: userData.email,
            //         categoryName: booking.categoryId.name,
            //         categoryIcon: booking.categoryId.icon,
            //         services: booking.serviceId,
            //         date: moment(booking.date.date).format('YYYY-MM-DD'),
            //         status: booking.status,
            //     };

            //     console.log()


            // })

            // const formattedBookings = declinedBookings.map(booking => {
            //     const formattedAddress = booking.addressId
            //         ? `${booking.addressId.address || 'No Address Provided'}, Lat: ${booking.addressId.latitude || 'Not Provided'}, Long: ${booking.addressId.longitude || 'Not Provided'}`
            //         : 'No Address Available';

            //     return {
            //         bookingId: booking._id,
            //         // serviceProvider: booking.serviceProviderId
            //         // ? {
            //         //     _id: booking.serviceProviderId._id,
            //         //     name: booking.serviceProviderId.name,
            //         //     status: booking.serviceProviderId.status,
            //         // }
            //         // : null,
            //         service: booking.serviceId
            //         // ? {
            //         //     _id: booking.serviceId._id,
            //         //     name: booking.serviceId.name,
            //         //     icon: booking.serviceId.icon,
            //         // }
            //         // : null,
            //         ,
            //         status: booking.status,
            //         date: moment(booking.date.date).format('YYYY-MM-DD'),
            //         time: booking.timeId ? booking.timeId.time : 'N/A',
            //         address: formattedAddress,
            //         serviceMenCount: booking.serviceMenCount || 0,
            //         icon_path: booking.icon_path || 'N/A',
            //     };
            // });

            const response = {
                success: true,
                totalDeclinedBookings: formattedBookings.length,
                bookings: formattedBookings,
            };

            return res.status(200).json(response);
        } catch (error) {
            console.error('Error fetching declined bookings:', error);
            return res.status(500).json({
                success: false,
                message: 'Error fetching declined bookings',
                error: error.message,
            });
        }
    }
    ,



    getTodaysBookings: async (req, res) => {
        try {
            const today = moment().startOf('day').toDate();
            const endOfDay = moment().endOf('day').toDate();

            const bookingDates = await BookingDate.find({
                date: { $gte: today, $lte: endOfDay }
            });

            if (bookingDates.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "No bookings found for today.",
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
                .populate("date")
                .populate("categoryId")
                .populate({
                    path: 'addressId',
                    select: 'address latitude longitude'
                })
                .populate('userId')
                .exec();


            const formattedBookings = await Promise.all(
                bookings.map(async (booking) => {
                    // console.log(booking);
                    const userData = await User.findById(booking.userId._id);
                    return {
                        bookingId: booking._id,
                        time: booking.timeId.time,
                        // userData : {
                        userId: booking.userId._id,
                        userName: userData.name,
                        userPhone: userData.phone,
                        userEmail: userData.email,
                        // },
                        categoryName: booking.categoryId.name,
                        categoryIcon: booking.categoryId.icon,
                        services: booking.serviceId,
                        address: booking.addressId.address,
                        latitude: booking.addressId.latitude,
                        longitude: booking.addressId.longitude,
                        date: moment(booking.date.date).format('YYYY-MM-DD'),
                        status: booking.status,
                    };
                })
            );
            // console.log(formattedBookings)
            const response = {
                success: true,
                totalBookings: formattedBookings.length,
                bookings: formattedBookings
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
                    select: 'time -_id'
                })
                .populate({
                    path: 'date',
                    select: 'date -_id'
                });

            if (!bookings || bookings.length === 0) {
                return res.status(404).json({ message: 'No bookings found' });
            }


            const activeBookings = bookings.filter(booking => booking.status !== 'canceled');
            const canceledBookings = bookings.filter(booking => booking.status === 'canceled');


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
                    select: 'name icon_path'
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

            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const userId = decoded.id;
            const { bookingId } = req.params;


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

            // if (!booking) {
            //     return res.status(404).json({ message: 'Booking not found or not accessible by this service provider.' });
            // }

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
                .populate('addressId', 'address latitude longitude')
                .populate('serviceProviderId', 'name')
                .populate('timeId', 'time')
                .populate('date')
                .sort({ createdAt: -1 });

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
                .populate('serviceProviderId', 'name email status')
                .populate('userId')
                .populate('serviceId', 'name icon')
                .populate('categoryId')
                .populate({
                    path: 'timeId',
                    select: 'time'
                })
                .populate({
                    path: 'addressId',
                    select: 'address latitude longitude'
                })
                .populate('date');

            if (completedBookings.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'No completed bookings found',
                });
            }

            const formattedBookings = await Promise.all(
                completedBookings.map(async (booking) => {
                    // console.log(booking);
                    const userData = await User.findById(booking.userId._id);
                    return {
                        bookingId: booking._id,
                        time: booking.timeId.time,
                        // userData : {
                        userId: booking.userId._id,
                        userName: userData.name,
                        userPhone: userData.phone,
                        userEmail: userData.email,
                        // },
                        categoryName: booking.categoryId.name,
                        categoryIcon: booking.categoryId.icon,
                        services: booking.serviceId,
                        address: booking.addressId.address,
                        latitude: booking.addressId.latitude,
                        longitude: booking.addressId.longitude,
                        date: moment(booking.date.date).format('YYYY-MM-DD'),
                        status: booking.status,

                    };

                })
            );


            // const formattedBookings = completedBookings.map(booking => ({
            //     bookingId: booking._id,
            //     serviceProvider: booking.serviceProviderId
            //         ? {
            //             _id: booking.serviceProviderId._id,
            //             name: booking.serviceProviderId.name,
            //             email: booking.serviceProviderId.email,
            //         }
            //         : null,
            //     user: booking.userId
            //         ? {
            //             _id: booking.userId._id,
            //             name: booking.userId.name,
            //             email: booking.userId.email,
            //         }
            //         : null,
            //     service: booking.serviceId
            //     // ? {
            //     //     _id: booking.serviceId._id,
            //     //     name: booking.serviceId.name,
            //     // }
            //     // : null
            //     ,
            //     category: booking.categoryId
            //         ? {
            //             _id: booking.categoryId._id,
            //             name: booking.categoryId.name,
            //         }
            //         : null,
            //     address: booking.addressId
            //         ? `${booking.addressId.street}, ${booking.addressId.city}, ${booking.addressId.state} - ${booking.addressId.zip}`
            //         : 'No Address Available',
            //     date: moment(booking.date.date).format('YYYY-MM-DD'),
            //     status: booking.status,
            // }));

            return res.status(200).json({
                success: true,
                message: 'Completed bookings fetched successfully',
                totalBookings: formattedBookings.length,
                bookings: formattedBookings,
            });
        } catch (error) {
            console.error('Error in getAllCompletedBookings:', error);
            return res.status(500).json({
                success: false,
                message: 'Server error',
                error: error.message,
            });
        }
    }
    ,

    getBookingCounts: async (req, res) => {
        try {
            const today = moment().startOf('day').toDate();
            const endOfDay = moment().endOf('day').toDate();
            const now = moment().toDate();

            const completedCount = await Booking.countDocuments({ status: 'completed' });

            const todaysBookingDates = await BookingDate.find({
                date: { $gte: today, $lte: endOfDay }
            });
            const todaysCount = await Booking.countDocuments({
                date: { $in: todaysBookingDates.map(date => date._id) }
            });

            const declinedCount = await Booking.countDocuments({ status: 'declined' });

            const upcomingCount = await Booking.countDocuments({
                $or: [
                    {
                        $expr: {
                            $gte: [
                                { $ifNull: [{ $dateFromString: { dateString: "$date.date" } }, new Date()] },
                                now
                            ]
                        }
                    },
                    {
                        timeId: { $ne: null },
                        $expr: {
                            $gte: [
                                { $ifNull: [{ $dateFromString: { dateString: "$timeId.time" } }, new Date()] },
                                now
                            ]
                        }
                    }
                ]
            });

            // Construct the response with counts as strings
            const response = {
                success: true,
                counts: {
                    completed: completedCount.toString(),
                    today: todaysCount.toString(),
                    declined: declinedCount.toString(),
                    upcoming: upcomingCount.toString()
                }
            };

            return res.status(200).json(response);
        } catch (error) {
            console.error("Error fetching booking counts:", error);
            return res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
        }
    },


    getUpcomingBookingsForServiceProvider: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const serviceProviderId = decoded.id;
            const now = moment();


            const bookings = await Booking.find({
                serviceProviderId,
                $or: [
                    {
                        $expr: {
                            $gte: [
                                { $ifNull: [{ $dateFromString: { dateString: "$date" } }, new Date()] },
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
                .populate('timeId', 'time')
                .populate('serviceId', 'name')
                .populate('userId', 'phone',)
                .populate('addressId', 'address latitude longitude')
                .populate("categoryId")
                .exec();


            if (bookings.length === 0) {
                return res.status(200).json({
                    success: true,
                    // totalBookings: 0,
                    bookings: []
                });
            }

            const formattedBookings = await Promise.all(
                bookings.map(async (booking) => {
                    // console.log(booking);
                    const userData = await User.findById(booking.userId._id);
                    return {
                        bookingId: booking._id,
                        time: booking.timeId.time,
                        // userData : {
                        userId: booking.userId._id,
                        userName: userData.name,
                        userPhone: userData.phone,
                        userEmail: userData.email,
                        // },
                        categoryName: booking.categoryId.name,
                        categoryIcon: booking.categoryId.icon,
                        services: booking.serviceId,
                        address: booking.addressId.address,
                        latitude: booking.addressId.latitude,
                        longitude: booking.addressId.longitude,
                        date: moment(booking.date.date).format('YYYY-MM-DD'),
                        status: booking.status,
                    }
                })
            )

            // const formattedBookings = bookings.map(async (booking) => ({
            //     _id: booking._id,
            //     timeId: booking.timeId ? {
            //         _id: booking.timeId._id,
            //         time: booking.timeId.time,
            //         id: booking.timeId._id
            //     } : null,
            //     userId: booking.userId ? {
            //         _id: booking.userId._id,
            //         phone: booking.userId.phone,
            //         name: booking.userId.name
            //     } : null,
            //     serviceId: booking.serviceId.map(service => ({
            //         _id: service._id,
            //         name: service.name
            //     })),
            //     categoryId: booking.categoryId ? booking.categoryId.toString() : null,
            //     addressId: booking.addressId ? {
            //         _id: booking.addressId._id,
            //         address: booking.addressId.address,
            //         latitude: booking.addressId.latitude,
            //         longitude: booking.addressId.longitude,
            //         id: booking.addressId._id
            //     } : null,
            //     status: booking.status,
            //     date: moment(booking.date).format('YYYY-MM-DD'),
            //     paymentStatus: booking.paymentStatus || 'pending',
            //     TotalAmount: booking.TotalAmount || null,
            //     serviceProviderId: booking.serviceProviderId ? {
            //         _id: booking.serviceProviderId._id,
            //         name: booking.serviceProviderId.name,
            //         status: booking.serviceProviderId.status
            //     } : null,
            //     icon_path: booking.icon_path || null,
            //     id: booking._id,
            //     address: booking.addressId
            //         ? `${booking.addressId.address}, Lat: ${booking.addressId.latitude}, Long: ${booking.addressId.longitude}`
            //         : null
            // }));


            const response = {
                success: true,
                totalBookings: formattedBookings.length,
                bookings: formattedBookings
            };

            return res.status(200).json(response);

        } catch (error) {
            console.error("Error fetching upcoming bookings for service provider:", error);
            return res.status(500).json({ success: false, message: 'Internal Server Error' });
        }
    },


    getBookingDetails: async (req, res) => {
        try {
            const { bookingId } = req.params;
    
           
            const bookingDetails = await Booking.findById(bookingId)
                .populate('categoryId', 'name icon')
                .populate('serviceId', 'name icon')
                .populate({
                    path: 'timeId',
                    select: 'time'
                })
                .populate('date')
                .populate({
                    path: 'addressId',
                    select: 'address latitude longitude'
                })
                .populate('userId', 'phone');
    
         
            if (!bookingDetails) {
                return res.status(404).json({
                    success: false,
                    message: 'No booking details found',
                });
            }
    
            
            const userData = await User.findById(bookingDetails.userId._id);
    
            const formattedBooking = {
                categoryName: bookingDetails.categoryId.name,
                categoryIcon: bookingDetails.categoryId.icon,
                services: bookingDetails.serviceId,
                time: bookingDetails.timeId.time,
                date: moment(bookingDetails.date.date).format('YYYY-MM-DD'),
                userId: bookingDetails.userId._id,
                address: bookingDetails.addressId.address,
                latitude: bookingDetails.addressId.latitude,
                longitude: bookingDetails.addressId.longitude,
                userPhone: userData ? userData.phone : null,
               
               
               
                
            };
    
            
            return res.status(200).json({
                success: true,
                message: 'Booking details fetched successfully',
                totalBookings: 1,
                bookings: [formattedBooking],
            });
        } catch (error) {
            console.error('Error in getBookingDetails:', error);
            return res.status(500).json({
                success: false,
                message: 'Server error',
                error: error.message,
            });
        }
    }
    
};