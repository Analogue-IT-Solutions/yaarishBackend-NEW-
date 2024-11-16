const Subscription = require('../../Models/Subscription');

module.exports = {
    get_plans: async (req, res) => {
		try {
			const subscriptions = await Subscription.find({ status: 'Active' }).select(['name', 'days', 'price', 'discount', 'status']);

			return res.status(200).json({ data: subscriptions });
		} catch (error) {
			return res.status(500).json({ message: 'Server error', error: error.message });
		}
	},

	
	getSubscriptionById: async (req, res) => {
		try {
			const { id } = req.params;

			const subscription = await Subscription.findById(id);

			if (!subscription) {
				return res.status(404).json({ message: 'Subscription not found' });
			}

			return res.status(200).json(subscription);
		} catch (error) {
			return res.status(500).json({ message: 'Error fetching subscription', error: error.message });
		}
	}

    
}