const City = require('../../Models/beatTheBox/city');

module.exports = {

    addCity: async (req, res) => {
        try {
            const { cityName } = req.body;
            if (!cityName) {
                return res.status(404).json({ message: 'city name is required' })
            }
            const exisitingCity = await City.findOne({
                cityName: cityName,
            });
           if (exisitingCity) {
            return res.status(400).json({message: 'City Name Already Exists'});
           }
           await exisitingCity.create();
        } catch (error) {
            console.log(error)
            res.status(500).json({
                message: 'Failed to create city',
                error: error.message,
            });
        }
    },
}