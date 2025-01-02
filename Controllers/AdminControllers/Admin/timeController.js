const Time = require('../../../Models/timeModel');

module.exports = {


time: async (req, res) => {
    const alltime = await Time.find().sort({ createdAt:-1 });
    //console.log("All countries:", allCountries);
    return res.render('alltime', {
        alltime: alltime,
        success: req.flash("success"),
        error: req.flash("error"),
    });
},


    createTimeEntry: async (req, res) => {
        try {
            const { time } = req.body;
            if (time && !/^([01]\d|2[0-3]):([0-5]\d)$/.test(time)) {
                return res.status(400).json({ message: `${time} is not a valid time format! Please use HH:mm format.` });
            }
    
          
            const newTimeSlot = new Time({ time });
            await newTimeSlot.save();
    
            
            return res.status(201).json({
                message: "Time slot created successfully",
                timeSlot: {
                    time: newTimeSlot.time,  
                    _id: newTimeSlot._id     
                }
            });
        } catch (error) {
            return res.status(400).json({ message: error.message });
        }
    },
}