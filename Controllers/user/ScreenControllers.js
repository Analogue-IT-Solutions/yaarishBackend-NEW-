const Screen = require('../../Models/screenModel');

module.exports = {
    AddScreen : async (req, res) => {
        try {
          const Screens = new Screen({
            screenNumber : req.body.screenNumber
            
          });
          await Screens.save();

          res.status(201).json({
            meesage: 'screens created successfully',
            Screens
          });


        }catch (error) {
            console.error(error);
            res.status(500).json({
                message: 'Failed to create Screens',
                error : error.message
            });
        }
      }
};