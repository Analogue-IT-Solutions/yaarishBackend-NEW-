const express = require("express");
const router = express.Router();

const MovieController = require('../Controllers/user/MovieTheaterController');
const authToken = require('../middleware/movieTheaterMiddleware');
const ScreenController = require('../Controllers/user/ScreenControllers');


//movie/
router.post('/login', MovieController.login);;
router.post('/Movie_details', authToken, MovieController.movie_Details);
router.post('/Bank_details', authToken, MovieController.bank_Details);
router.post('/passord-verification', authToken, MovieController.change_Password_otp);
router.post('/verify-otp-movie', authToken, MovieController.verify_otp_movie);
router.post ('/change-password', authToken, MovieController.change_password);

//Screen
router.post('/create-screen',authToken, ScreenController.AddScreen);
router.get('/get-screens',authToken, ScreenController.getScreens );





module.exports = router;