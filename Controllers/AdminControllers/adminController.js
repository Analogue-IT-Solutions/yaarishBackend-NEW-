const path = require("path");

const User = require("../../Models/userModel.js");
const Country = require('../../Models/Country.js');
const Subscription = require("../../Models/Subscription.js");
// const buyer = require("../../models/vendorModels/buyerModel.js");
const Setting = require("../../Models/settings.js");
// const plans = require("../../models/adminModels/planModel.js");
// const category = require("../../models/adminModels/categoryModel.js");
const isAdmin = require('../../middleware/authMiddleware.js');
const handleFileUpload = require('../../middleware/authMiddleware.js');

module.exports = {
    dashBoard: async (req, res) => {
        try {
            const Admin = await User.find().countDocuments();
            const Users = await User.find({ status: "Active" }).countDocuments();
            const ServiceProviders = await User.find({ status: "Active" }).countDocuments();
            const MovieTheater = await User.find({ status: "Active" }).countDocuments();
            const ActiveCountries = await Country.find().countDocuments();
            const InactiveCountries = await Country.find().countDocuments();
            const Subscriptions = await Subscription.find().countDocuments();
            // const CGST = await Setting.find().countDocuments();
            // const SGST = await Setting.findOne().countDocuments();
            // const AdminCharge = await Setting.find().countDocuments();
            // const CallSupport = await Setting.find().countDocuments();
            // const WhatsAppNumber = await Setting.find().countDocuments();
            return res.render("dashboard", {
                Admin: Admin,
                Users: Users,
                ServiceProviders: ServiceProviders,
                MovieTheater: MovieTheater,
                ActiveCountries: ActiveCountries,
                InactiveCountries: InactiveCountries,
                Subscriptions: Subscriptions,
                // CGST: CGST,
                // SGST: SGST,
                // AdminCharge: AdminCharge,
                // CallSupport:CallSupport,
                // WhatsAppNumber:WhatsAppNumber,
                success: req.flash("success"),
                error: req.flash("error"),
            })
        } catch (error) {
            console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/admin/dashboard");
        }
    },

    dashboardData : async (req, res) => {
        try {
            
            const adminsCount = await User.countDocuments();  
            const usersCount = await User.countDocuments();    
            const serviceProvidersCount = await User.countDocuments();  
            const movieTheatersCount = await User.countDocuments();  
    
            
            const dashboardData = {
                Admins: adminsCount,
                Users: usersCount,
                ServiceProviders: serviceProvidersCount,
                MovieTheaters: movieTheatersCount
            };
    
           
            res.render('dashboard', {
                success: req.flash('success'),
                error: req.flash('error'),
                ...dashboardData  
            });
    
        } catch (err) {
            console.error("Error fetching dashboard data:", err);
            req.flash('error', 'Failed to load dashboard data');
            res.redirect('/error');  
        }
    },

    Profile: async (req, res) => {
        try {
            const userId = req.session.admin._id;
            if (!userId) {
                req.flash("error", "Invalid user Id");
                return res.redirect("/admin/Users");
            }
            const userExists = await User.findById(userId);
            if (!userExists) {
                // req.flash("error", "Invalid user details");
                return res.redirect("/admin/Users");
            }
            return res.render("profile", {
                userExists: userExists,
                success: req.flash("success"),
                error: req.flash("error"),
            })
        } catch (error) {
            console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/admin/dashboard");
        }
    },


    update_profile: async (req, res) => {
        try {
            const userId = req.params.id;
            const { firstName, email, phoneNumber, isAdmin } = req.body;
            const profilePicture = req.files ? req.files.profilePicture : null;

            if (!userId) {
                req.flash("error", "Invalid user Id");
                return res.redirect("/admin/profile");
            }

            const emailRegex = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/;
            const phoneRegex = /^\d{10}$/;
            const nameRegex = /^[A-Za-z\s]{2,90}$/;

            if (firstName && !nameRegex.test(firstName)) {
                req.flash("error", "Invalid first name format. Only alphabets and spaces are allowed (2-90 characters).");
                return res.redirect("/admin/profile");
            }


            const user = await User.findById(userId);
            if (!user) {
                req.flash("error", "Invalid user details");
                return res.redirect("/admin/profile");
            }


            user.name = firstName || user.name;


            if (email && email !== user.email) {
                if (!emailRegex.test(email)) {
                    req.flash("error", "Invalid email format");
                    return res.redirect("/admin/profile");
                }

                const existingEmail = await User.findOne({ email });
                if (existingEmail) {
                    req.flash("error", "Email already exists");
                    return res.redirect("/admin/profile");
                }

                user.email = email;
            }

            if (phoneNumber && phoneNumber !== user.phone) {
                if (!phoneRegex.test(phoneNumber)) {
                    req.flash("error", "Invalid phone number format. Phone number must be exactly 10 digits.");
                    return res.redirect("/admin/profile");
                }

                const existingPhone = await User.findOne({ phone: phoneNumber });
                if (existingPhone) {
                    req.flash("error", "Phone number already exists");
                    return res.redirect("/admin/profile");
                }

                user.phone = phoneNumber;
            }

            if (profilePicture) {

                if (user.profilePicture) {
                    await deleteFile(user.profilePicture);
                }

                const profilePicturePath = await handleFileUpload(profilePicture, "profilePictures");
                user.profilePicture = profilePicturePath;
            }


            user.isAdmin = isAdmin || user.isAdmin;


            await user.save();

            req.flash("success", "User details updated successfully");
            return res.redirect(`/admin/update-profile`);
        } catch (error) {
            console.error("Error in update_profile:", error);
            req.flash("error", "Internal server error");
            return res.redirect("/admin/update-profile");
        }
    },


    Admin: async (req, res) => {
        try {
            const users = await User.find({ role: 'admin' });
            // console.log(users)

            return res.render("Admin", {
                allUser: users,
                success: req.flash("success"),
                error: req.flash("error"),
            });
        } catch (error) {
            console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/admin/dashboard");
        }
    },

    storeAdmin: async (req, res) => {
        try {

            const { name, email, phone } = req.body;


            if (!name || !email || !phone) {
                req.flash('error', 'All fields are required');
                return res.redirect('/admin');
            }


            const existingUser = await User.findOne({ email });
            if (existingUser) {
                req.flash('error', 'Admin with this email already exists');
                return res.redirect('/admin');
            }


            const newAdmin = new User({
                name,
                email,
                phone,
                role: 'admin',
            });


            await newAdmin.save();

            req.flash('success', 'New admin added successfully');
            return res.redirect('/admin/Admin');
        } catch (error) {
            console.log(error);
            req.flash('error', 'Internal server error');
            return res.redirect('/admin/Admin');
        }
    },

    User: async (req, res) => {
        try {
            const users = await User.find({ role: 'user' });
            // console.log(users)

            return res.render("User", {
                allUser: users,
                success: req.flash("success"),
                error: req.flash("error"),
            });
        } catch (error) {
            console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/admin/dashboard");
        }
    },




    service_provider: async (req, res) => {
        try {
            const service_provider = await User.find({ role: 'service_provider' });
            // console.log(users)

            return res.render("serviceProvider", {
                allUser: service_provider,
                success: req.flash("success"),
                error: req.flash("error"),
            });
        } catch (error) {
            console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/admin/dashboard");
        }
    },


    movie_theater: async (req, res) => {
        try {
            const users = await User.find({ role: 'movie_theater' });
            // console.log(users)

            return res.render("movieTheater", {
                allUser: users,
                success: req.flash("success"),
                error: req.flash("error"),
            });
        } catch (error) {
            console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/admin/dashboard");
        }
    },


    updateAdmin: async (req, res) => {
        try {
            const userId = req.params.id;
            const updateData = req.body; 
            const user = await User.findOneAndUpdate(
                { _id: userId, role: 'admin' },
                updateData,
                { new: true }
            );

            if (!user) {
                req.flash("error", "Admin not found");
                return res.redirect("/admin/Admin");
            }

            req.flash("success", "Admin updated successfully");
            return res.redirect("admin/Admin");
        } catch (error) {
            console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/admin/Admin");
        }
    },

    deleteAdmin: async (req, res) => {
        try {
            const userId = req.params.id;

            const user = await User.findOneAndDelete({ _id: userId, role: 'admin' });

            if (!user) {
                req.flash("error", "Admin not found");
                return res.redirect("/admin/Admin");
            }

            req.flash("success", "Admin deleted successfully");
            return res.redirect("/admin/Admin");
        } catch (error) {
            console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/admin/Admin");
        }
    },

    // updateUser: async (req, res) => {
    //     try {
    //         const userId = req.params.id;
    //         const updateData = req.body;

    //         const user = await User.findOneAndUpdate(
    //             { _id: userId, role: 'user' },
    //             updateData,
    //             { new: true }
    //         );

    //         if (!user) {
    //             req.flash("error", "User not found");
    //             return res.redirect("/admin/User");
    //         }

    //         req.flash("success", "User updated successfully");
    //         return res.redirect("/admin/User");
    //     } catch (error) {
    //         console.log(error);
    //         req.flash("error", "Internal server error");
    //         return res.redirect("/admin/User");
    //     }
    // },

    // deleteUser: async (req, res) => {
    //     try {
    //         const userId = req.params.id;

    //         const user = await User.findOneAndDelete({ _id: userId, role: 'user' });

    //         if (!user) {
    //             req.flash("error", "User not found");
    //             return res.redirect("/admin/User");
    //         }

    //         req.flash("success", "User deleted successfully");
    //         return res.redirect("/admin/User");
    //     } catch (error) {
    //         console.log(error);
    //         req.flash("error", "Internal server error");
    //         return res.redirect("/admin/User");
    //     }
    // },

    // updateServiceProvider: async (req, res) => {
    //     try {
    //         const userId = req.params.id;
    //         const updateData = req.body;

    //         const user = await User.findOneAndUpdate(
    //             { _id: userId, role: 'service_provider' },
    //             updateData,
    //             { new: true }
    //         );

    //         if (!user) {
    //             req.flash("error", "Service Provider not found");
    //             return res.redirect("/admin/ServiceProvider");
    //         }

    //         req.flash("success", "Service Provider updated successfully");
    //         return res.redirect(`/admin/ServiceProvider`);
    //     } catch (error) {
    //         console.log(error);
    //         req.flash("error", "Internal server error");
    //         return res.redirect("/admin/ServiceProvider");
    //     }
    // },

    // deleteServiceProvider: async (req, res) => {
    //     try {
    //         const userId = req.params.id;

    //         const user = await User.findOneAndDelete({ _id: userId, role: 'service_provider' });

    //         if (!user) {
    //             req.flash("error", "Service Provider not found");
    //             return res.redirect("/admin/ServiceProvider");
    //         }

    //         req.flash("success", "Service Provider deleted successfully");
    //         return res.redirect("/admin/ServiceProvider");
    //     } catch (error) {
    //         console.log(error);
    //         req.flash("error", "Internal server error");
    //         return res.redirect("/admin/ServiceProvider");
    //     }
    // },



    // updateMovieTheater: async (req, res) => {
    //     try {
    //         const userId = req.params.id;
    //         const updateData = req.body;

    //         const user = await User.findOneAndUpdate(
    //             { _id: userId, role: 'movie_theater' },
    //             updateData,
    //             { new: true }
    //         );

    //         if (!user) {
    //             req.flash("error", "Movie Theater not found");
    //             return res.redirect("/admin/movieTheater");
    //         }

    //         req.flash("success", "Movie Theater updated successfully");
    //         return res.redirect("/admin/movieTheater");
    //     } catch (error) {
    //         console.log(error);
    //         req.flash("error", "Internal server error");
    //         return res.redirect("/admin/movieTheater");
    //     }
    // },

    // deleteMovieTheater: async (req, res) => {
    //     try {
    //         const userId = req.params.id;

    //         const user = await User.findOneAndDelete({ _id: userId, role: 'movie_theater' });

    //         if (!user) {
    //             req.flash("error", "Movie Theater not found");
    //             return res.redirect("/admin/movieTheater");
    //         }

    //         req.flash("success", "Movie Theater deleted successfully");
    //         return res.redirect("/admin/movieTheater");
    //     } catch (error) {
    //         console.log(error);
    //         req.flash("error", "Internal server error");
    //         return res.redirect("/admin/movieTheater");
    //     }
    // },


}