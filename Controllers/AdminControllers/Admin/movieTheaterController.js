const MovieTheater = require('../../../Models/movieTheater');
const Executive = require('../../../Models/Executive');
const bcrypt = require('bcrypt');
const { body, validationResult } = require('express-validator');
const nodemailer = require('nodemailer');
const { generateRandomPassword } = require('../../../middleware/LoginMiddleware');
const { sendMailCredentials } = require('../../../middleware/LoginMiddleware');
module.exports = {

    movie_theater: async (req, res) => {
        try {

            const movieTheater = await MovieTheater.find({ role: 'movie_theater' });

            const executives = await Executive.find({}, 'name _id');
            // console.log(executives);
            return res.render("movieTheater", {
                allmovieTheater: movieTheater,
                executives: executives,
                success: req.flash("success"),
                error: req.flash("error"),
            });
        } catch (error) {
            console.error("Error in movie_theater function:", error);
            req.flash("error", "Internal server error");
            return res.redirect("/admin/dashboard");
        }
    },


    storeMovieTheater: async (req, res) => {
        try {
            await body('Movie_theater_name')
                .notEmpty().withMessage('Name is required')
                .isLength({ min: 3 }).withMessage('Name must be at least 4 characters long')
                .run(req);

            await body('email_id')
                .notEmpty().withMessage('Email is required')
                .isEmail().withMessage('Valid email is required')
                .run(req);

            await body('phone_number')
                .notEmpty().withMessage('Phone Number is required')
                .matches(/^[6-9]\d{9}$/).withMessage('Phone Number must be a valid 10-digit Indian number starting with 6-9')
                .run(req);
            // await body('password')
            //     .notEmpty().withMessage('Password is required')
            //     .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long')
            //     .matches(/[A-Z]/).withMessage('Password must include at least one uppercase letter')
            //     .matches(/[0-9]/).withMessage('Password must include at least one number')
            //     .matches(/[@$!%*?&#]/).withMessage('Password must include at least one special character')
            //     .run(req);
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                req.flash('error', errors.array().map(err => err.msg).join(', '));
                return res.redirect('/admin/movieTheater');
            }
            const { Movie_theater_name, email_id, phone_number, Executive } = req.body;
            if (!Movie_theater_name || !email_id || !phone_number || !Executive) {
                req.flash('error', 'All fields are required');
                return res.redirect('/admin/movieTheater');
            }
            const existingUser = await MovieTheater.findOne({ email });
            if (existingUser) {
                req.flash('error', 'Movie theater admin with this email already exists');
                return res.redirect('/admin/movieTheater');
            }
            const generatedPassword = await generateRandomPassword();
            const hashedPassword = await bcrypt.hash(generatedPassword, 10);

            const newMovieTheater = new MovieTheater({
                Movie_theater_name,
                email_id,
                phone_number,
                password: hashedPassword,
                role: 'movie_theater',
                Executive,
            });

            await newMovieTheater.save();

            await sendMailCredentials(email_id, Movie_theater_name, generatedPassword);

            req.flash('success', 'New admin added successfully');
            return res.redirect('/admin/movieTheater');
        } catch (error) {
            console.log(error);
            req.flash('error', 'Internal server error');
            return res.redirect('/admin/movieTheater');
        }
    },


    updateMovieTheater: async (req, res) => {
        try {
            const movieTheaterId = req.params.id;
            const updateData = req.body;
            const movieTheater = await MovieTheater.findOneAndUpdate(
                { _id: movieTheaterId, role: 'movie_theater' },
                updateData,
                { new: true }
            );

            if (!movieTheater) {
                req.flash('error', "Movie Theater not found");
                return res.redirect('/admin/movieTheater');
            }

            req.flash("success", "Movie Theater updated successfully");
            return res.redirect("/admin/movieTheater");

        } catch (error) {
            req.flash('error', "Internal server error ");
            return res.redirect('/admin/movieTheater');
        }
    },

    deleteMovieTheater: async (req, res) => {
        try {
            const movieTheaterId = req.params.id;

            const movieTheater = await MovieTheater.findOneAndDelete({ _id: movieTheaterId, role: 'movie_theater' });

            if (!movieTheater) {
                req.flash("error", "Movie Theater not found");
                return res.redirect("/admin/Admin");
            }

            req.flash("success", "Movie Theater deleted successfully");
            return res.redirect("/admin/movieTheater");
        } catch (error) {
            req.flash("error", "Internal server error");
            return res.redirect("/admin/movieTheater");
        }
    },

}