const Show = require('../../Models/beat the box/showTiming');


module.exports = {
    createShow : async (req, res) => {
        try {
          const { showTime, screenId, screenNumber } = req.body;
          const newShow = new Show({
            showTime,
            screenId,
            screenNumber,
          });
      
          await newShow.save();
          return res.status(201).json({
            message: "Show created successfully",
            show: newShow,
          });
        } catch (error) {
          return res.status(500).json({ error: "Failed to create show" });
        }
      },

      updateShow : async (req, res) => {
        try {
          const { id } = req.params;
          const { showTime, screenId, screenNumber } = req.body;
          let show = await Show.findById(id);
      
          if (!show) {
            return res.status(404).json({ error: "Show not found" });
          }
          show.showTime = showTime || show.showTime;
          show.screenId = screenId || show.screenId;
          show.screenNumber = screenNumber || show.screenNumber;
          if (screenId) {
            show = await show.populate("screenId").execPopulate();
          }
          await show.save();
          return res.status(200).json({
            message: "Show updated successfully",
            show,
          });
        } catch (error) {
          return res.status(500).json({ error: "Failed to update show" });
        }
      },

      getAllShows : async (req, res) => {
        try {
          const shows = await Show.find().populate("screenId").exec();
          return res.status(200).json({ shows });
        } catch (error) {
          return res.status(500).json({ error: "Failed to fetch shows" });
        }
      },

      getShowById : async (req, res) => {
        try {
          const { id } = req.params;
          const show = await Show.findById(id).populate("screenId").exec();
      
          if (!show) {
            return res.status(404).json({ error: "Show not found" });
          }
      
          return res.status(200).json({ show });
        } catch (error) {
          return res.status(500).json({ error: "Failed to fetch show" });
        }
      }
}