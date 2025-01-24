// const TimeSlots = require('../../Models/beatTheBox/date');
// const Shows = require('../../Models/beatTheBox/showTiming');
// const screen = require('../../Models/beatTheBox/screenModel');
// const Movie = require('../../Models/beatTheBox/Movie');

// module.exports = {
//     addMovieToDate : async (req, res) => {
//         try {
//             const { dateSlots, screen, movie, showTimings } = req.body;
//             // if (!dateSlots || !screen || !movie || !Array.isArray(showTimings)) {
//             //     return res.status(400).json({ message: 'Invalid input. Please provide all required fields.' });
//             // }
//             const allShows = await Shows.find({ screen });
//             const allShowIds = allShows.map(show => show._id.toString());
//             const selectedShowIds = showTimings.map(show => show.toString());
//             const gapShows = allShowIds.filter(showId => !selectedShowIds.includes(showId));
//             const timeSlot = await TimeSlots.findOneAndUpdate(
//                 { dateSlots, screen },
//                 {
//                     movie,
//                     showTimings,
//                     gapShows: gapShows.join(','), 
//                     movieName: (await Movie.findById(movie)).name,
//                     language: (await Movie.findById(movie)).language,
//                 },
//                 { new: true, upsert: true }
//             );
//             res.status(200).json({
//                 message: 'Movie added successfully.',
//                 timeSlot,
//             });
//         } catch (error) {
//             console.error('Error adding movie to date:', error);
//             res.status(500).json({ message: 'Internal server error', error });
//         }
//     },
// }