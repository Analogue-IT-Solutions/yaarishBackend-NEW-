const express = require("express");
const router = express.Router();

const MovieController = require('../Controllers/user/MovieTheaterController');



router.post('/login', MovieController.login);;
router.post('/Movie_details', MovieController.movie_Details );
// router.post('/Bank_details',MovieController.Bank_Details );





module.exports = router;