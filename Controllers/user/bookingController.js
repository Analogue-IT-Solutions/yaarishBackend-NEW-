const Booking = require('../../Models/booking');
const Settings = require('../../Models/settings');
const {sendWelcomeNotification} = require('../../middleware/fireBaseMiddleware');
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


const notification = {
    sendWelcomeNotification: async (token, title, message, data) => {
        console.log(`Mock notification sent to ${token} with title "${title}" and message "${message}"`);
        console.log(`Additional data:`, data);
        return Promise.resolve();
    }
};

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

            const settings = await Settings.findOne();
            if (!settings || settings.initialAmount === undefined) {
                return res.status(500).json({ message: 'Initial amount not found in settings.' });
            }


            const totalAmount = settings.initialAmount * parsedServiceIds.length;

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
                TotalAmount: totalAmount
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
            const user = await User.findById(booking.userId);

            if (userdata && userdata.fcm_token.length > 0) {
                const notificationMessage = `You have a Booking request for ${booking.servicename} on ${booking.date} at ${booking.time}.`;
                const additionalData = {
                    type: 'booking_request',
                    bookingId: booking._id
                };
                for (const token of userdata.fcm_token) {
                    await notification.sendWelcomeNotification(
                        token,
                        ` ${serviceProvider.name}`,
                        notificationMessage,
                        additionalData
                    );
                }
            }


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


            const booking = await Booking.findById(bookingId)
                .populate({
                    path: 'serviceId',
                    select: 'name',
                })
                .populate('userId', 'email phone name');



            if (!booking) {
                return res.status(404).json({ message: 'Booking not found' });
            }

            const payuConfig = {
                merchantKey: '8606337',
                salt: 'BuoA4HAo4GIZ5AvMYRPVyFX80sDSrWxg',
                authUrl: 'https://test.payu.in/_payment', // Use sandbox URL for testing
            };


            const bookingIdStr = booking._id ? booking._id.toString() : 'N/A';
            const totalAmount = booking.TotalAmount || '0';
            const serviceNames = booking.serviceId.map(service => service.name).join(', ') || 'Unknown Service';
            const userId = booking.userId?._id?.toString() || 'N/A';
            const userEmail = booking.userId?.email || 'Unknown Email';
            const userPhone = booking.userId?.phone || 'Unknown Phone';
            const userName = booking.userId?.name || 'Unknown Name';


            const txnid = `Txn${Date.now()}`;


            const hashString = `${payuConfig.merchantKey}|${bookingIdStr}|${totalAmount}|Booking for ${serviceNames}|${userId}|${userEmail}|||||||||||${payuConfig.salt}`;
            const hash = crypto.createHash('sha512').update(hashString).digest('hex');

            const payUData = {
                key: payuConfig.merchantKey,
                txnid: txnid,
                amount: totalAmount,
                productinfo: `Booking for ${serviceNames}`,
                firstname: userName,
                email: userEmail,
                phone: userPhone.toString(),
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


            const currentTime = new Date();


            const bookingDateTime = new Date(booking.date.date);
            const [hour, minute] = booking.timeId.time.split(':').map(Number);
            bookingDateTime.setHours(hour);
            bookingDateTime.setMinutes(minute);


            const cancelThreshold = new Date(bookingDateTime.getTime() - 2 * 60 * 60 * 1000);


            if (currentTime > cancelThreshold && currentTime <= bookingDateTime) {
                return res.status(400).json({
                    message: 'Booking cannot be canceled within 2 hours of the scheduled time.',
                });
            }


            booking.status = 'canceled';

            if (serviceProvider && serviceProvider.fcm_token && user.fcm_token.length > 0) {
                const notificationMessage = `You are invited to ${booking.status} on ${booking.date} at ${booking.time}.`;
                const additionalData = { name: serviceProvider ? serviceProvider.name : 'serviceProvider' };

                for (const token of user.fcm_token) {
                    await notification.sendWelcomeNotification(
                        token,
                        `Service Accepted from ${serviceProvider ? serviceProvider.name : 'Service Provider'}`,
                        notificationMessage,
                        additionalData
                    );
                }
            }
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

            const declinedBookings = await Booking.find({ serviceProviderId: serviceProviderId, status: 'declined' })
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
                    const userData = booking.userId ? await User.findById(booking.userId._id) : null;
                    const address = booking.addressId ? booking.addressId : { address: null, latitude: null, longitude: null };
                    const time = booking.timeId ? booking.timeId.time : null;

                    return {
                        bookingId: booking._id,
                        time: time || undefined,
                        userId: booking.userId ? booking.userId._id : undefined,
                        userName: userData ? userData.name : undefined,
                        userPhone: userData ? userData.phone : undefined,
                        userEmail: userData ? userData.email : undefined,
                        categoryName: booking.categoryId ? booking.categoryId.name : undefined,
                        categoryIcon: booking.categoryId ? booking.categoryId.icon : undefined,
                        services: booking.serviceId,
                        address: address.address,  // Will be null if no address is found
                        latitude: address.latitude,  // Will be null if no latitude is found
                        longitude: address.longitude,  // Will be null if no longitude is found
                        date: moment(booking.date.date).format('YYYY-MM-DD'),
                        status: booking.status,
                    };
                })
            );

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
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const serviceProviderId = decoded.id;
            const today = moment().startOf('day').toDate();
            const endOfDay = moment().endOf('day').toDate();

            const bookingDates = await BookingDate.find({serviceProviderId: serviceProviderId,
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
                    const userData = booking.userId ? await User.findById(booking.userId._id) : null;

                    return {
                        bookingId: booking._id,
                        time: booking.timeId ? booking.timeId.time : null,
                        userId: booking.userId ? booking.userId._id : null,
                        userName: userData ? userData.name : "Unknown User",
                        userPhone: userData ? userData.phone : "N/A",
                        userEmail: userData ? userData.email : "N/A",
                        categoryName: booking.categoryId ? booking.categoryId.name : "Uncategorized",
                        categoryIcon: booking.categoryId ? booking.categoryId.icon : "default-icon.png",
                        services: booking.serviceId || [],
                        address: booking.addressId ? booking.addressId.address : "Address not available",
                        latitude: booking.addressId ? booking.addressId.latitude : "0",
                        longitude: booking.addressId ? booking.addressId.longitude : "0",
                        date: booking.date ? moment(booking.date.date).format('YYYY-MM-DD') : null,
                        status: booking.status,
                    };
                })
            );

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

            // Extract and verify token
            if (!req.headers.authorization) {
                return res.status(401).json({ success: false, message: 'Authorization token is required' });
            }

            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const userId = decoded.id;
            const now = moment();


            const bookings = await Booking.find({
                userId,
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
                .populate('serviceId', 'name icon_path')
                .populate('categoryId', 'name icon')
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
                serviceId: booking.serviceId.map(service => ({ _id: service._id, name: service.name, icon: service.icon })),
                categoryId: booking.categoryId ? { _id: booking.categoryId._id, name: booking.categoryId.name, iconPath: booking.categoryId.icon } : null,
                addressId: booking.addressId ? {
                    _id: booking.addressId._id,
                    address: booking.addressId.address,
                    latitude: booking.addressId.latitude,
                    longitude: booking.addressId.longitude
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

            // if (booking.serviceProviderId && booking.serviceProviderId.toString() !== loggedInUserId) {
            //     return res.status(403).json({ message: 'Unauthorized to modify this booking.' });
            // }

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

            const user = await User.findById(booking.userId);
            if (user && user.fcm_token.length > 0) {
                const notificationMessage = `Your Booking for ${booking.servicename} on ${booking.date} at ${booking.time}.`;
                const additionalData = { name: serviceProvider.name };

                for (const token of user.fcm_token) {
                    await notification.sendWelcomeNotification(
                        token,
                        `Service Accepted from ${serviceProvider.name}`,
                        notificationMessage,
                        additionalData
                    );
                }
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

            const user = await User.findById(booking.userId);
            if (user && user.fcm_token.length > 0) {
                const notificationMessage = `Your Booking for ${booking.servicename} on ${booking.date} at ${booking.time}.`;
                const additionalData = { name: serviceProvider.name };

                for (const token of user.fcm_token) {
                    await notification.sendWelcomeNotification(
                        token,
                        `Service Accepted from ${serviceProvider.name}`,
                        notificationMessage,
                        additionalData
                    );
                }
            }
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

            // if (!filteredBookings || filteredBookings.length === 0) {
            //     return res.status(404).json({ message: 'No bookings found for this service provider with valid addresses.' });
            // }

            return res.status(200).json({ booking: filteredBookings });

        } catch (error) {
            console.error('Error fetching bookings for service provider:', error);
            return res.status(500).json({ message: 'Error fetching bookings', error: error.message });
        }
    },
    getBookingHistory: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const userId = decoded.id;

            const bookings = await Booking.find({ userId })
                .populate({
                    path: 'serviceId',
                    select: 'name description price',
                })
                .populate({
                    path: 'serviceProviderId',
                    select: 'name contact status',
                })
                .populate({
                    path: 'timeId',
                    select: 'time -_id',
                })
                .populate({
                    path: 'date',
                    select: 'date -_id',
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
    }
    ,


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
            // console.log(booking)

            const serviceProvider = await User.findById(booking.serviceProviderId);
            const user = await User.findById(booking.userId);

            if (user && user.fcm_token && user.fcm_token.length > 0) {
                const notificationMessage = `Your service request has been completed. Service was provided by ${serviceProvider ? serviceProvider.name : 'the service provider'} on ${booking.date} at ${booking.time}.`;

                const additionalData = {
                    serviceProviderName: serviceProvider ? serviceProvider.name : 'Service Provider',
                    bookingDate: booking.date,
                    bookingTime: booking.time
                };

                for (const token of user.fcm_token) {
                    await notification.sendWelcomeNotification(
                        token,
                        `Service Completed by ${serviceProvider ? serviceProvider.name : 'Service Provider'}`,
                        notificationMessage,
                        additionalData
                    );
                }
            }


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
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const serviceProviderId = decoded.id;
            const completedBookings = await Booking.find({ serviceProviderId: serviceProviderId, status: 'completed' })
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
                    select: 'address latitude longitude'  // Ensure addressId is populated with necessary fields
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
                    const userData = booking.userId ? await User.findById(booking.userId._id) : null;
                    const address = booking.addressId ? booking.addressId : { address: null, latitude: null, longitude: null };
                    const time = booking.timeId ? booking.timeId.time : null;
                    return {
                        bookingId: booking._id,
                        time: time || undefined,
                        userId: booking.userId ? booking.userId._id : undefined,
                        userName: userData ? userData.name : undefined,
                        userPhone: userData ? userData.phone : undefined,
                        userEmail: userData ? userData.email : undefined,
                        categoryName: booking.categoryId ? booking.categoryId.name : undefined,
                        categoryIcon: booking.categoryId ? booking.categoryId.icon : undefined,
                        services: booking.serviceId,
                        address: address.address,
                        latitude: address.latitude,
                        longitude: address.longitude,
                        date: moment(booking.date.date).format('YYYY-MM-DD'),
                        status: booking.status,
                    };

                })
            );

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
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const serviceProviderId = decoded.id;
            const today = moment().startOf('day').toDate();
            const endOfDay = moment().endOf('day').toDate();
            const now = moment().toDate();
            const completedCount = await Booking.countDocuments({
                status: 'completed',
                serviceProviderId
            });

            const todaysBookingDates = await BookingDate.find({
                date: { $gte: today, $lte: endOfDay }
            });

            const todaysCount = await Booking.countDocuments({
                serviceProviderId,
                date: { $in: todaysBookingDates.map(date => date._id) }
            });

            const declinedCount = await Booking.countDocuments({
                status: 'declined',
                serviceProviderId
            });

            const upcomingCount = await Booking.countDocuments({
                serviceProviderId: serviceProviderId,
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
    }
    ,

    //upcoming
    getUpcomingBookingsForServiceProvider: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const serviceProviderId = decoded.id;
            const now = moment();


            const bookings = await Booking.find({
                serviceProviderId: serviceProviderId,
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
                .populate('addressId')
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
                    console.log(booking);
                    const userData = await User.findById(booking.userId._id);
                    const address = booking.addressId ? booking.addressId : { address: null, latitude: null, longitude: null };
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
                        address: address.address,  // Will be null if no address is found
                        latitude: address.latitude,  // Will be null if no latitude is found
                        longitude: address.longitude,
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
                .populate('categoryId')
                .populate('serviceId', 'name icon')
                .populate({
                    path: 'timeId',
                    select: 'time'
                })
                .populate('date')
                .populate({
                    path: 'addressId'
                })
                .populate('userId', 'phone');


            if (!bookingDetails) {
                return res.status(404).json({
                    success: false,
                    message: 'No booking details found',
                });
            }
            if(!bookingDetails.addressId){
                return res.status(404).json({
                    success: false,
                    message: 'No address found',
                });
            }

            if(!bookingDetails.timeId){
                return res.status(404).json({
                    success: false,
                    message: 'No time found',
                });
            }

            if(!bookingDetails.userId){
                return res.status(404).json({
                    success: false,
                    message: 'No user found',
                });
            }

            if(!bookingDetails.categoryId){
                return res.status(404).json({
                    success: false,
                    message: 'No category found',
                });
            }

            if(!bookingDetails.serviceId){
                return res.status(404).json({
                    success: false,
                    message: 'No service found',
            });

            }




            const userData = await User.findById(bookingDetails.userId);
console.log(bookingDetails )
            const formattedBooking = {
                bookingId: bookingDetails._id,
                categoryName: bookingDetails.categoryId.name,
                categoryIcon: bookingDetails.categoryId.icon,
                services: bookingDetails.serviceId,
                time: bookingDetails.timeId.time,
                date: moment(bookingDetails.date.date).format('YYYY-MM-DD'),
                userId: bookingDetails.userId,
                address: bookingDetails.addressId.address,
                latitude: bookingDetails.addressId.latitude,
                longitude: bookingDetails.addressId.longitude,
                userPhone: userData ? userData.phone : null,




            };


            return res.status(200).json({
                success: true,
                message: 'Booking details fetched successfully',
                totalBookings: 1,
                bookings: formattedBooking,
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