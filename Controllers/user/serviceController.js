const Service = require('../../Models/Service');
const User = require('../../Models/userModel');
const Category = require('../../Models/categoriesModel');


module.exports = {
    getServiceProviders: async (req, res) => {
		try {

			const serviceProviders = await User.find({ role: 'service_provider' })



			const providersWithUserDetails = serviceProviders.map(provider => ({
				_id: provider._id,
				name: provider.name,
				contact: provider.phone,
				icon_path: provider.icon_path,
				status: provider.status,

			}));

			res.status(200).json({
				message: 'Service providers fetched successfully',
				serviceProviders: providersWithUserDetails,
			});
		} catch (error) {
			res.status(500).json({
				message: 'Error fetching service providers',
				error: error.message,
			});
		}
	},

    getServiceProviders: async (req, res) => {
		try {
			const users = await User.find({ role: 'service_provider' });
			const hasServiceProviders = users.length > 0;

			res.json({
				hasServiceProviders,
				count: users.length,
				users
			});
		} catch (error) {
			res.status(500).json({ error: 'An error occurred while fetching service providers.' });
		}
	},

    get_services: async (req, res) => {
		try {

			const services = await Service.find({ status: 'Active' }).select(['_id', 'name', 'icon_path', 'category']);


			const categories = await Category.find({ status: 'Active' }).select(['_id', 'name', 'icon_path']);


			const response = {
				categories: categories.map(category => ({
					category_id: category._id,
					category_name: category.name,
					category_icon: category.icon_path,
					services: []
				}))
			};

			services.forEach(service => {
				const category = response.categories.find(cat => cat.category_id.toString() === service.category.toString());
				if (category) {
					category.services.push({
						service_id: service._id,
						service_name: service.name
					});
				}
			});


			return res.status(200).json(response);
		} catch (error) {
			return res.status(500).json({ message: 'Server error', error: error.message });
		}
	},

	getServiceById: async (req, res) => {
		try {
			const { categoryId } = req.params;
			const services = await Service.find({ category: categoryId }).select(['_id', 'name', 'icon_path']);

			if (!services || services.length === 0) {
				return res.status(404).json({ message: 'No services found for this category' });
			}

			const processedServices = services.map(service => ({
				_id: service._id,
				name: service.name,
				icon: service.icon_path
			}));

			return res.status(200).json({ data: processedServices });
		} catch (error) {
			return res.status(500).json({ message: 'Server error', error: error.message });
		}
	},


	

	my_services: async (req, res) => {
		const user = await User.findOne({ _id: req.user.id }).populate('services');
		return res.status(200).json({ 'services': user.services });
	},

}