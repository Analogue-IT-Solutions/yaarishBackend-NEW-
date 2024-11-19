const Category = require('../../Models/categoriesModel');
const Service = require('../../Models/Service');
const User = require('../../Models/userModel');
const SelectedCategory = require('../../Models/selectedCategory');
const jwt = require("jsonwebtoken");
const mongoose = require('mongoose')


module.exports = {
	getServices: async (req, res) => {
		try {
			const services = await Category.find().select(['name', 'status', 'icon_path']);

			res.status(200).json({ services });
		} catch (error) {
			res.status(500).json({ message: 'Error fetching services', error });
		}
	},

	getServicesbyId: async (req, res) => {
		try {
			const { id } = req.params;


			const service = await Category.findById(id).select('_id category');

			if (!service) {
				return res.status(404).json({ message: 'service not found' });
			}


			const services = await Service.find({ categoryId: id }).select('_id name description');

			res.status(200).json({
				message: 'Category and services retrieved successfully',
				category: {
					_id: service._id,
					service: service.service
				},
				services: services
			});

		} catch (error) {
			console.error('Error fetching category and services:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
			res.status(500).json({ message: 'Error fetching category and services', error: JSON.stringify(error, Object.getOwnPropertyNames(error)) });
		}
	},

	Select_Services : async (req, res) => {
		console.log("Processing Select_Services...");
	  
		try {
		  const { categoryIds } = req.body;
		  const token = req.headers.authorization.split(' ')[1];  
	  
		//   console.log("Token received:", token);
	
		  const decoded = jwt.verify(token, 'T:HisIsThEESCEReeeetKeyffffor');
		//   console.log("Decoded Token:", decoded);
	  
		  const userId  = decoded.id;  

	  
		//   console.log("User ID received from token:", userId);
		//   console.log("Category IDs received:", categoryIds);
	  
		  const validserviceIds = categoryIds
			.filter(id => mongoose.Types.ObjectId.isValid(id))
			.map(id => new mongoose.Types.ObjectId(id));
	  
		  if (validserviceIds.length === 0) {
			return res.status(400).json({ message: "Invalid service IDs provided" });
		  }
	  
		  
		  const services = await Category.find({ _id: { $in: validserviceIds }, status: 'Active' }).select('name');
		  const serviceNames = services.map(category => category.name);
	  
		//   console.log("Category Names to be saved:", serviceNames);
	  
		  
		  const updateResult = await User.updateOne(
			{ _id: userId },
			{ $set: { services: serviceNames } }
		  );
	  
		//   console.log("Update Operation Result:", updateResult);
	  
		 
		  const selectedCategory = new SelectedCategory({
			userId: new mongoose.Types.ObjectId(userId),
			categoryIds: validserviceIds
		  });
	  
		  await selectedCategory.save();
		  console.log("Selected Categories saved in table");
	  
		  
		  const updatedUser = await User.findById(userId);
		//   console.log("Updated User Document:", updatedUser);
	  
		  if (!updatedUser) {
			return res.status(404).json({ message: "User not found" });
		  }
	  
		  
		  let adhar_card = false;
		  let driving_license = false;
		  let passport = false;
	  
		  const verify_user = await User.findById(userId).populate('country_id');
		  const code = verify_user.country_id.code;
	  
		  if (code === '+91') {
			adhar_card = true;
		  } else {
			passport = true;
		  }
	  
		  return res.status(200).json({
			message: "Services updated successfully", 
			user: updatedUser, 
			adhar_card, 
			driving_license, 
			passport
		  });
	  
		} catch (error) {
		  console.error("Error in Select_services:", error.message);
		  return res.status(500).json({ message: "Server error", error: error.message });
		}
	  }
};