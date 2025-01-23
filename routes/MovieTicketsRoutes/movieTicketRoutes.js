const express = require("express");
const router = express.Router();
const userMovieController = require('../../Controllers/MovieTickets/userMovieController');


router.get('/cities', userMovieController.getCities);
router.get('/citites/:id', userMovieController.getMoviesByCitites);





module.exports = router;