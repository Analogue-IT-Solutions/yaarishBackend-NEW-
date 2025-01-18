const express = require("express");
const router = express.Router();

const MovieTheaterController = require('../Controllers/beatTheBox/MovieTheaterController');
const authToken = require('../middleware/movieTheaterMiddleware');
const ScreenController = require('../Controllers/beatTheBox/ScreenControllers');
const SeatLayoutController = require('../Controllers/beatTheBox/seatLayoutController');
const MovieController = require('../Controllers/beatTheBox/MovieController');
const  ShowController = require('../Controllers/beatTheBox/ShoowControllers');
const CastandCrewController = require('../Controllers/beatTheBox/castAndCrewControllers');
const DateController = require('../Controllers/beatTheBox/DateController');


//movie
router.post('/register', MovieTheaterController.register_movie);
router.post('/login', MovieTheaterController.login);
router.post('/Movie_details', authToken, MovieTheaterController.movie_Details);
router.post('/Bank_details', authToken, MovieTheaterController.bank_Details);
router.patch('/update-bank/:id', authToken, MovieTheaterController.updateBankDetails);
router.post('/passord-verification', authToken, MovieTheaterController.change_Password_otp);
router.post('/verify-otp-movie', authToken, MovieTheaterController.verify_otp_movie);
router.post ('/change-password', authToken, MovieTheaterController.change_password);
router.get('/Profile',authToken, MovieTheaterController.Profile);

//Screen
router.post('/create-screen',authToken, ScreenController.AddScreen);
router.patch('/update-screen/:id', authToken,ScreenController.updateScreen);
router.get('/get-screens',authToken, ScreenController.getScreens );



//Seat Layout
router.post("/seat-layout",authToken, SeatLayoutController.createSeatLayout); 
router.get("/seat-layout/:screenId",authToken, SeatLayoutController.getSeatLayout); 
router.patch("/seat-layout/:screenId",authToken, SeatLayoutController.updateSeatAvailability);


//Movie
router.post('/movies',authToken, MovieController.createMovie);
router.get('/get-movies',authToken, MovieController.getMovies);
router.get('/movies/:id',authToken, MovieController.getMovieById);
router.put('/update-movies/:id',authToken, MovieController.updateMovie);

//show
router.post("/shows",authToken, ShowController.createShow);
router.put("/shows/:id",authToken, ShowController.updateShow);
router.get("/get-shows",authToken, ShowController.getAllShows);
router.get("/get-shows/:id",authToken, ShowController.getShowById);

//cast and crew 
router.post('/cast/:movieId', authToken,CastandCrewController.createCast);
router.post('/crew/:movieId', authToken,CastandCrewController.createCrew);
router.put('/crew/:crewId/:movieId', authToken, CastandCrewController.updateCrew);
router.put('/cast/:castId/:movieId',authToken,  CastandCrewController.updateCast);
router.get('/getCatAndCrew',authToken, CastandCrewController.getCast);

//date
router.post('/add-date-movie',authToken, DateController.addMovieToDate);
// router.get('/available-show-timings/:date/:screenId', DateController.getAvailableShowTimings);
// router.get('/movies-by-date/:date', DateController.getMoviesByDate);








module.exports = router;