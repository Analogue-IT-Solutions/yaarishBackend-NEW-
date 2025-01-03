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
        userId,
        address,
        latitude,
        longitude,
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
    
    try {
      // if (!Array.isArray(addresses) || addresses.length === 0) {
        //     return res.status(400).json({ message: 'Invalid input. Please provide an array of addresses.' });
        // }
        const token = req.headers.authorization.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const serviceProviderId = decoded.id;
    
        
        const addresses = req.body;

      const formattedAddresses = addresses.map(addr => ({
        address: addr.address,
        latitude: addr.latitude,
        longitude: addr.longitude,
      }));


      const savedAddresses = await Address.insertMany(formattedAddresses);

  //
      User.findByIdAndUpdate(serviceProviderId, { selectLocation: true }, { new: true })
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
      const token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const serviceProviderId = decoded.id;
  
      const allAddresses = await Address.find({ serviceProviderId });
  
      if (allAddresses.length === 0) {
        return res.status(404).json({
          message: 'No locations found for the specified service provider',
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
  }
  ,


  getAddress: async (req, res) => {
    const { addressId } = req.params;

    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({ message: 'Authorization token is missing' });
      } 
      const token = authHeader.split(' ')[1];
      if (!token) {
        return res.status(401).json({ message: 'Token is missing' });
      } 
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const userId = decoded.id;  
      const address = await Address.findById(addressId).populate('user').exec(); 
      if (!address) {
        return res.status(404).json({ message: 'Address not found' });
      }  
      if (address.user._id.toString() !== userId) {
        return res.status(403).json({ message: 'Access denied: This address does not belong to the current user' });
      }
      return res.status(200).json(address);
  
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
      
      const token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const userId = decoded.id;
      const addresses = await Address.find({ userId }).sort({ createdAt: -1 });
      console.log(addresses);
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