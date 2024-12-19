const express = require("express");
const router = express.Router();

const MovieController = require('../Controllers/user/MovieTheaterController');
const authToken = require('../middleware/movieTheaterModdleware');
const ScreenController = require('../Controllers/user/ScreenControllers');


//movie/
router.post('/login', MovieController.login);;
router.post('/Movie_details', authToken, MovieController.movie_Details);
router.post('/Bank_details', authToken, MovieController.bank_Details);

//Screen
router.post('/create-screen',authToken, ScreenController.AddScreen);
router.get('/get-screens',authToken, ScreenController.getScreens );





module.exports = router;