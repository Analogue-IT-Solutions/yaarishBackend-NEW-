const Address = require('../../Models/address');
const {isSubscriberActive} = require('../../middleware/authMiddleware');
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
        message: 'Address added suessfully',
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

  defaultAddress: async (req, res) => {
    try {
      const { addressId } = req.params;
      const token = req.headers.authorization?.split(' ')[1];
      if (!token) return res.status(401).json({ status: false });
  
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const userId = decoded.id;
  
      await Address.updateMany({ userId }, { $set: { status: false } });
  
      const updatedAddress = await Address.findOneAndUpdate(
        { _id: addressId, userId },
        { $set: { status: true } },
        { new: true }
      );
  
      if (!updatedAddress) return res.status(404).json({ status: false });
  
      return res.status(200).json({
        message: 'Default address updated successfully.',
        // status: true,
      });
    } catch (error) {
      console.error('Error:', error);
      return res.status(500).json({ status: false });
    }
  }
  ,

  select_location: async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({ message: 'Authorization token missing' });
      }
  
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const serviceProviderId = decoded.id;
  
      const addresses = req.body;
      if (!Array.isArray(addresses) || addresses.length === 0) {
        return res.status(400).json({ message: 'Invalid input. Provide an array of addresses.' });
      }
  
      const formattedAddresses = addresses.map(addr => ({
        address: addr.address,
        latitude: addr.latitude,
        longitude: addr.longitude,
        serviceProviderId,
        userId: serviceProviderId,
      }));
      const savedAddresses = await Address.insertMany(formattedAddresses);
  
      const subscriber = await User.findById(serviceProviderId);
  
      if (!subscriber) {
        return res.status(404).json({ message: 'User not found' });
      }
  
      if (!subscriber.suvscription_status) {
        await User.findByIdAndUpdate(
          serviceProviderId,
          { screen_status: 'Subscription' },
          { new: true }
        );
        return res.status(422).json({
          message: 'Access denied. Subscription is not active.',
          subscription_status: false,
        });
      }
  
      const updatedUser = await User.findByIdAndUpdate(
        serviceProviderId,
        { screen_status: 'Proof_verification' },
        { new: true }
      );
  
      return res.status(201).json({
        message: 'Addresses added successfully',
        addresses: savedAddresses,
        screen_status: updatedUser.screen_status,
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Internal Server Error' });
    }
  }
  ,
  

  get_all_locations: async (req, res) => {
    try {
      const token = req.headers.authorization.split(' ')[1];
      if (!token) {
        return res.status(401).json({ message: 'Authorization token missing' });
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const serviceProviderId = decoded.id;

      const locations = await Address.find({ serviceProviderId }).sort({ createdAt: -1 });

      if (!locations || locations.length === 0) {
        return res.status(404).json({ message: 'Locations not found' });
      }

      return res.status(200).json({
        success: true,
        locations: locations,
      });
    } catch (error) {
      return res.status(500).json({
        message: 'Error fetching locations',
        error: error.message,
      });
    }
  },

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
    try {
      const { addressId } = req.params;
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