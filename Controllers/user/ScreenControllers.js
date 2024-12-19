const Screen = require('../../Models/screenModel');

module.exports = {
    createScreen : async (req, res) => {
        try {
          const { screenNumber } = req.body;
          if (!screenNumber) {
            return res.status(400).json({ message: 'Screen number is required.' });
          }
          const screen = new Screen({ screenNumber });
          const savedScreen = await Screen.save();     
          res.status(201).json({ message: 'Screen created successfully.', screen: savedScreen });
        } catch (error) {
          console.error('Error creating screen:', error.message);
          res.status(500).json({ message: 'Failed to create screen.', error: error.message });
        }
      }
};