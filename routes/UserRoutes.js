const express = require("express");
const router = express.Router();

const UserControllers = require('../Controllers/user/UserController');
const BookingController = require('../Controllers/user/bookingController');
const TimeController = require('../Controllers/user/timeController');
const AddressController = require('../Controllers/user/addressController');
const WishlistController = require('../Controllers/user/WishlistController');
const ServiceController = require('../Controllers/user/serviceController');
const CategoryController = require('../Controllers/user/categoryController');
const auth = require('../middleware/authMiddlewares');
const SubscriptionController = require('../Controllers/user/subscriptioncontroller');
const CurrencyController = require('../Controllers/user/currencyController');
const {verifyServiceProviderDocs, allowProfileSwitch} = require('../middleware/ProfileMiddleware');




router.post("/register",UserControllers.register);

router.get('/get-country', UserControllers.get_country);                     
router.post('/login',UserControllers.login);
router.post('/create-password',UserControllers.create_password);
router.post('/forget-password',UserControllers.forget_password);                // email/phone2
router.post('/reset-password',UserControllers.reset_password);
router.post('/logout',UserControllers.logout);

router.put('/verify-otp',auth, UserControllers.verify_otp);
router.get('/resend-otp',auth, UserControllers.resend_otp);  
router.get('/profile', auth, UserControllers.profile);
router.patch('/update-profile',UserControllers.update_profile)
router.post('/proof-varification', auth, UserControllers.proof_verification);


//switch profile
router.post("/switch-profile",auth, allowProfileSwitch, UserControllers.switchProfile);
router.get("/dashboard", auth,UserControllers.getUserDashboard);
router.get("/service-provider/dashboard", auth, verifyServiceProviderDocs,UserControllers.getServiceProviderDashboard);



//service
router.get('/get-services', ServiceController.get_services);
router.get('/get-services/:categoryId',auth, ServiceController.getServiceById);

router.post('/my-services',auth,ServiceController.my_services);
router.post('/get-providers', ServiceController.getServiceProviders);

//categories
router.get('/get-category',CategoryController.getCategories);
router.get('/get-categories/:id', CategoryController.getCategoriesbyId);
router.post('/select-categories/:userId',auth, CategoryController.Select_categories)



//booking
router.post('/book-service',auth, BookingController.createBooking);
router.get('/get-service-booking', auth, BookingController.getBookings);
router.get('/get-booking/:bookingId',auth ,BookingController. getBookingById);
router.patch('/bookings/:id/cancel',auth, BookingController.cancelBooking); 
router.get('/get-History',auth,BookingController.getBookingHistory);  //history
router.get('/today-booking' ,auth, BookingController.getTodaysBookings);  // todays booking
router.get('/upcoming-bookings',auth, BookingController.getUpcomingBookings);  //upcoming bookings
router.patch('/:userId/accept-booking/:bookingId', auth, BookingController.acceptBooking); // accept booking
router.patch('/bookings/:bookingId/decline', auth, BookingController.declineBooking); // decline booking
router.get('/service-provider/:serviceProviderId/bookings',auth,BookingController. getServiceProviderBookings); // get bookings from service provider side

//Date&Time
 //router.post('/add-date', calenderConteoller.addDate);
router.post('/add-time', TimeController.createTimeEntry);
// router.get('/dates', TimeController.getDates);
router.get('/time',TimeController.getTimeSlots);
router.get('/time/:id', TimeController.getTimeById);
// router.get('/date/:id', TimeController.getDateById);

// //serviceproviders
// router.post('/create-request', ServiceRequestController.createServiceRequest);
// router.put('/update-request',ServiceRequestController.updateRequestStatus);
// router.get('/service-providers', ApiController.getServiceProviders);

//addresso
router.post('/address' ,auth, AddressController.addAddress);
router.get('/get-address/:addressId',auth,AddressController. getAddress);
router.get('/get-All-address',AddressController.getAllAddresses);
router.patch('/update/:addressId',auth, AddressController.updateAddress);
router.delete('/delete/:addressId',auth,AddressController.deleteAddress);




//wishlist
router.post('/wishlist-add' ,auth, WishlistController.addServiceToWishlist);
router.get('/wishlist',auth, WishlistController.getWishlist);
router.post('/wishlist-payment' ,auth, WishlistController.makePayment);


//currency
router.post('/add-currency',CurrencyController.createCurrency );
router.get('/get-currency', CurrencyController.getCurrencies);
router.patch('/update-currency/:currencyId', CurrencyController.updateCurrency);



//subscription
router.get('/get-subscription/:id',auth, SubscriptionController.getSubscriptionById);



module.exports = router;