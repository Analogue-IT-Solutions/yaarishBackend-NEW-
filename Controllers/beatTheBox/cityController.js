const City = require('../../Models/beatTheBox/city');

module.exports = {

    addCity: async (req, res) => {
        try {
            const { cityName } = req.body;
            if (!cityName || typeof cityName !== 'string' || cityName.trim() === '') {
                return res.status(400).json({ message: 'Valid city name is required' });
            }
            const existingCity = await City.findOne({ cityName: cityName.trim() });
            if (existingCity) {
                return res.status(400).json({ message: 'City name already exists' });
            }
            const newCity = await City.create({ cityName: cityName.trim() });
            return res.status(201).json({
                message: 'City created successfully',
            });
        } catch (error) {
            console.error(error);
            res.status(500).json({
                message: 'Failed to create city',
                error: error.message,
            });
        }
    },

   updateCity: async (req, res) =>{
    try{
        const {cityName, cityId, status} = req.body;
        const cityExists = await  City.findById(cityId);
        if (!cityExists) {
            return res.status(400).json({ message: "Invalid city details" });
        }
        if (cityName) {
            const existingCity = await City.findOne({
                cityName: cityName,
            });
            if (existingCity) {
                return res.status(400).json({ message: 'City Name already exists' });
            }
            cityExists.cityName = cityName || cityExists.cityName;
            cityExists.status = status || cityExists.status;
        }
        await cityExists.save();
        return res.status(200).json({ message: "Updated successfully" });
    } catch (error) {
        res.status(500).json({ message: 'Failed to update city', error: error.message });
    }
   },

getCities: async (req, res) => {
    try{
        const allCities = await City.find({status: 'Active'}).sort({createdAt: -1});
        if(!allCities){
            return res.status(404).json({message: 'No city found'});
        }   
        return res.status(200).json({allCities});
    } catch (error) {
        res.status(500).json({ message: 'Failed to get cities', error: error.message });
    }
}


}