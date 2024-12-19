const express = require("express");
const router = express.Router();

const MovieController = require('../Controllers/user/MovieTheaterController');
const auth = require('../middleware/authMiddlewares');
const ScreenController = require('../Controllers/user/ScreenControllers');


//movie/
router.post('/login', MovieController.login);;
router.post('/Movie_details', auth, MovieController.movie_Details);
router.post('/Bank_details', auth, MovieController.bank_Details);

//Screen
router.post('/create-screen',auth, ScreenController.AddScreen);





module.exports = router;