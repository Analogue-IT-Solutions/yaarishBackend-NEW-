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

			return res.status(200).json({ services });
		} catch (error) {
			return res.status(500).json({ message: 'Error fetching services', error });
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

			return res.status(200).json({
				message: 'Category and services retrieved successfully',
				category: {
					_id: service._id,
					service: service.service
				},
				services: services
			});

		} catch (error) {
			console.error('Error fetching category and services:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
			return res.status(500).json({ message: 'Error fetching category and services', error: JSON.stringify(error, Object.getOwnPropertyNames(error)) });
		}
	},

	Select_Services: async (req, res) => {
		try {
			// Parse `categoryIds` to ensure it's an array
			let categoryIds = req.body.categoryIds;

			const token = req.headers.authorization.split(' ')[1];
			const decoded = jwt.verify(token, process.env.JWT_SECRET);
			const userId = decoded.id;

			const selectedCategory = new SelectedCategory({
				userId: userId,
				categoryIds: categoryIds
			});

			await selectedCategory.save();

			const updatedUser = await User.findById(userId);
			if (!updatedUser) {
				return res.status(404).json({ message: "User not found" });
			}

			const serviceNames = await Category.find({ _id: { $in: categoryIds } }).select('name');
			//console.log(serviceNames);

			let adhar_card = false;
			let driving_license = false;
			let passport = false;

			// Get the user's country code
			const verify_user = await User.findById(userId).populate('country_id');
			const code = verify_user.country_id.code;

			for (let i = 0; i < serviceNames.length; i++) {
				if (serviceNames[i].name === 'Driving') {
					driving_license = true;
					break; // Stop checking once we know 'Driving' is found
				}
			}

			// If the loop completes without finding 'Driving'
			if (!driving_license) {
				if (code === '+91') {
					adhar_card = true; // Indian users default to adhar card
				} else {
					passport = true; // Non-Indian users default to passport
				}
			}



			updatedUser.adhar_card = adhar_card;
			updatedUser.driving_license = driving_license;
			updatedUser.passport = passport;


			await updatedUser.save();

			return res.status(200).json({
				message: "Services updated successfully",
				user: updatedUser,
				adhar_card,
				driving_license,
				passport
			});

		} catch (error) {
			console.error("Error in Select_Services:", error.message);
			return res.status(500).json({ message: "Server error", error: error.message });
		}
	}
};