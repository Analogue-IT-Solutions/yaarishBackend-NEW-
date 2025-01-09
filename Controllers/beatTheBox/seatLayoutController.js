const SeatLayout = require('../../Models/beat the box/seatLayout');
const Seat = require('../../Models/beat the box/seat');

module.exports = {
  saveLayout: async (req, res) => {
    try {
      const { screenId, rows, columns, rowGaps, columnGaps, seats } = req.body;
      const seatDocs = await Seat.insertMany(seats);
      const layout = new SeatLayout({
        screenId,
        rows,
        columns,
        rowGaps,
        columnGaps,
        seats: seatDocs.map(seat => seat._id),
      });
      await layout.save();
      res.status(201).json(layout);
    } catch (error) {
      res.status(500).json({ message: 'Error saving layout', error });
    }
  },

  getLayout: async (req, res) => {
    try {
      const { layoutId } = req.params;
      const layout = await SeatLayout.findById(layoutId).populate('seats');
      res.status(200).json(layout);
    } catch (error) {
      res.status(500).json({ message: 'Error fetching layout', error });
    }
  },
};
