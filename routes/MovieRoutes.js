const express = require("express");
const router = express.Router();

const MovieTheaterController = require('../Controllers/beatTheBox/MovieTheaterController');
const authToken = require('../middleware/movieTheaterMiddleware');
const ScreenController = require('../Controllers/beatTheBox/ScreenControllers');
const SeatLayoutController = require('../Controllers/beatTheBox/seatLayoutController');
const MovieController = require('../Controllers/beatTheBox/MovieController');
const CastAndCrewController = require('../Controllers/beatTheBox/crewAndcastController');


//movie/
router.post('/register', MovieTheaterController.register_movie);
// router.post('/login', MovieTheaterController.login);
router.post('/Movie_details', authToken, MovieTheaterController.movie_Details);
router.post('/Bank_details', authToken, MovieTheaterController.bank_Details);
router.patch('/update-bank/:id', authToken, MovieTheaterController.updateBankDetails);
router.post('/passord-verification', authToken, MovieTheaterController.change_Password_otp);
router.post('/verify-otp-movie', authToken, MovieTheaterController.verify_otp_movie);
router.post ('/change-password', authToken, MovieTheaterController.change_password);

//Screen
router.post('/create-screen',authToken, ScreenController.AddScreen);
router.patch('/update-screen/:id', authToken,ScreenController.updateScreen);
router.get('/get-screens',authToken, ScreenController.getScreens );



//Seat Layout
router.post('/save',authToken, SeatLayoutController.saveLayout); 
router.get('/:layoutId',authToken,SeatLayoutController.getLayout); 


//Movie
router.post("/add",authToken, MovieController.addMovie);
router.put("/update/:id",authToken, MovieController.editMovie);
router.put("/add-crew-details/:id",authToken, MovieController.addCrewDetails);
router.get("/get-movies",authToken, MovieController.getAllMovies);
router.get("/screen/:screenId",authToken, MovieController.getMoviesByScreen);


//cast and crew 
router.post('/castCrew', authToken,CastAndCrewController.addMembers );



module.exports = router;