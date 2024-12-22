const Address = require('../../Models/address');
const User = require('../../Models/userModel');
const jwt = require("jsonwebtoken");

//

module.exports = {
  addAddress: async (req, res) => {
    try {
      const { address = "", latitude = "", longitude = "" } = req.body;
      const token = req.headers.authorization.split(' ')[1];
			const decoded = jwt.verify(token, process.env.JWT_SECRET);
			const userId = decoded.id;

      const createdAddress = await Address.create({
        address,
        latitude,
        longitude
      });

      const user = await User.findByIdAndUpdate(
        userId,
        { address: createdAddress._id },
        { new: true, runValidators: true }
      );

      if (!user) {
        return res.status(404).json({
          message: 'User not found'
        });
      }

      return res.status(201).json({
        message: 'Address added successfully',
        address: {
          id: createdAddress._id,
          address: createdAddress.address || "",
          latitude: createdAddress.latitude || "",
          longitude: createdAddress.longitude || ""
        }
      });

    } catch (error) {
      return res.status(500).json({
        message: 'Error adding address',
        error: error.message
      });
    }
  },

  select_location: async (req, res) => {
    // console.log(req.body);
    const addresses = req.body;

    try {
      // if (!Array.isArray(addresses) || addresses.length === 0) {
      //     return res.status(400).json({ message: 'Invalid input. Please provide an array of addresses.' });
      // }


      const formattedAddresses = addresses.map(addr => ({
        address: addr.address,
        latitude: addr.latitude,
        longitude: addr.longitude,
      }));


      const savedAddresses = await Address.insertMany(formattedAddresses);

      const token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const userId = decoded.id;
  
      User.findByIdAndUpdate(userId, { selectLocation: true }, { new: true })
        .then(updatedUser => {
          if (!updatedUser) {
            console.warn("User not found during selectLocation update");
          }
        })
        .catch(err => console.error("Error updating selectLocation:", err.message));

      return res.status(201).json({
        message: 'Addresses added successfully',
        addresses: savedAddresses
      });
    } catch (error) {
      return res.status(500).json({
        message: 'Error adding addresses',
        error: error.message
      });
    }
  },


  get_all_locations: async (req, res) => {
    try {

      const allAddresses = await Address.find();


      if (allAddresses.length === 0) {
        return res.status(404).json({
          message: 'No locations found',
        });
      }

      return res.status(200).json({
        message: 'Locations retrieved successfully',
        addresses: allAddresses,
      });
    } catch (error) {
      return res.status(500).json({
        message: 'Error retrieving locations',
        error: error.message,
      });
    }
  },


  getAddress: async (req, res) => {
    const { addressId } = req.params;
    try {
      const address = await Address.findById(addressId).populate('user').exec();
      if (address) {
        return res.status(200).json(address);
      } else {
        return res.status(404).json({ message: 'Address not found' });
      }
    } catch (error) {
      return res.status(500).json({ message: 'Error fetching address', error: error.message });
    }
  },

  //     updateAddress: async (req, res) => {
  //       const { addressId } = req.params;

  //       try {

  //           const updatedAddress = await Address.findByIdAndUpdate(addressId, req.body, { new: true });

  //           if (updatedAddress) {
  //               res.status(200).json({ message: 'Address updated successfully', updatedAddress });
  //           } else {
  //               res.status(404).json({ message: 'Address not found' });
  //           }
  //       } catch (error) {
  //           res.status(500).json({ message: 'Error updating address', error: error.message });
  //       }
  //   },


  getAllAddresses: async (req, res) => {
    try {

      const addresses = await Address.find();
      return res.status(200).json({
        success: true,
        data: addresses
      });
    } catch (error) {
      return res.status(500).json({ message: 'Error fetching addresses', error: error.message });
    }
  },

  deleteAddress: async (req, res) => {
    const { addressId } = req.params;

    try {
      const deletedAddress = await Address.findByIdAndDelete(addressId);

      if (deletedAddress) {
        return res.status(200).json({ message: 'Address deleted successfully' });

      } else {
        return res.status(404).json({ message: 'Address not found' });
      }
    } catch (error) {
      return res.status(500).json({ message: 'Error deleting address', error: error.message });
    }
  }


}