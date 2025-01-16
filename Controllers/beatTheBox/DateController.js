const Date = require('../../Models/beatTheBox/date');
const Movie = require('../../Models/beatTheBox/Movie');
const show = require('../../Models/beatTheBox/showTiming');

module.exports = {
    addOrUpdateShowTimings : async (req, res) => {
        try {
            const { movieId, date, selectedShowTimings, screenId } = req.body;
            if (!screenId || !movieId || !date || !selectedShowTimings) {
                return res.status(400).json({ message: 'Missing required fields.' });
            }
            const allShowTimings = await show.find({ screenId });
            const gapShows = allShowTimings
                .filter(show => !selectedShowTimings.includes(show._id.toString()))
                .map(show => show._id);
            const dateEntry = await DateModel.findOneAndUpdate(
                { date, movie: movieId, screenId },
                {
                    $set: { showTimings: selectedShowTimings, gapShows },
                },
                { new: true, upsert: true }
            );
            const savedDataEntry = await dateEntry.save();
            res.status(200).json({ message: 'Show timings updated successfully.', data: savedDataEntry });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Failed to update show timings.', error });
        }
    },

    getAvailableShowTimings : async (req, res) => {
        try {
            const { date, screenId } = req.params;
            if (!date || !screenId) {
                return res.status(400).json({ message: 'Date and screenId are required.' });
            }
            const dateEntries = await Date.find({ date, screenId }).populate('showTimings');
            const selectedShowTimings = dateEntries.flatMap(entry =>
                entry.showTimings.map(show => show._id.toString())
            );
            const allShowTimings = await show.find({ screenId });
            const availableShowTimings = allShowTimings.filter(
                show => !selectedShowTimings.includes(show._id.toString())
            );
            res.status(200).json({
                message: 'Available show timings retrieved successfully.',
                data: availableShowTimings,
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Failed to retrieve available show timings.', error });
        }
    },

    getMoviesByDate: async (req, res) => {
        try {
            const { date } = req.params; 
            const dateEntries = await DateModel.find({ date })
                .populate({
                    path: 'movie',
                    select: 'movieName movieType duration censorship language castName nameInMovie crewName designation'
                })
                .populate({
                    path: 'showTimings',
                    select: 'showTime screenId screenNumber',
            
                })
                .populate({
                    path: 'screen',
                    select: 'screenName'
                });
            if (!dateEntries || dateEntries.length === 0) {
                return res.status(404).json({ message: 'No movies found for the given date.' });
            }
    
            // M
            const responseData = dateEntries.map(entry => ({
                movie: {
                    movieName: entry.movie?.movieName,
                    movieType: entry.movie?.movieType,
                    duration: entry.movie?.duration,
                    censorship: entry.movie?.censorship,
                    language: entry.movie?.language,
                    castName: entry.movie?.castName,
                    nameInMovie: entry.movie?.nameInMovie,
                    crewName: entry.movie?.crewName,
                    designation: entry.movie?.designation,
                },
                showTimings: entry.showTimings?.map(show => ({
                    showTime: show.showTime,
                    screenNumber: show.screenNumber,
                    screenName: show.screenId?.screenName,
                })),
                gapShows: entry.gapShows,
                dateSlots: entry.dateSlots,
                screen: {
                    screenName: entry.screen?.screenName,
                    location: entry.screen?.location,
                }
            }));
    
            // Send success response
            res.status(200).json({ message: 'Movies retrieved successfully.', data: responseData });
        } catch (error) {
            console.error(error);
            res.status(500).json({ message: 'Failed to retrieve movies.', error });
        }
    }
    
}