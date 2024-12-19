const express = require("express");
const router = express.Router();

const MovieController = require('../Controllers/user/MovieTheaterController');


//movie
router.post('/login', MovieController.login);;
router.post('/Movie_details', MovieController.movie_Details );
router.post('/Bank_details',MovieController.bank_Details );

//Screen
router.post('/')





module.exports = router;