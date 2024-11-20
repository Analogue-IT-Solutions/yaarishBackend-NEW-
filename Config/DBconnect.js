const mongoose = require("mongoose");

const connectDatabase = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI, {
            useUnifiedTopology: true,
            useNewUrlParser: true,
        })
            .then(() => {
                //console.log("Database Connected")
                return
            })
            .catch(() => {
                //console.log("Database is Not Connected")
                return
            })
    }
    catch (error) {
        //console.log(error)
    }
};

module.exports = connectDatabase;