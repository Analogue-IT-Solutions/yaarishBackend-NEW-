const express = require("express");
const dotenv = require("dotenv").config();
const cors = require("cors");
var path = require('path');
var hbs = require('hbs');
const fileUpload = require('express-fileupload');
const nodemailer = require('nodemailer');//nodemailer
var session = require('express-session');
var flash = require('connect-flash');
const connectDatabase = require("./Config/DBconnect.js");
const mongoDBSession = require("connect-mongodb-session")(session);

const UserRoutes = require('./routes/UserRoutes.js');
const MovieRoutes = require('./routes/MovieRoutes.js');
const docsRoutes = require('./routes/adminRoutes/docsRoutes.js');

const adminAuthRouter = require("./routes/adminRoutes/adminAuthRouter.js");
const adminRouter = require("./routes/adminRoutes/adminRouter.js");
const MovieTicketsRoutes = require('./routes/MovieTicketsRoutes/movieTicketRoutes.js');

const {initScheduledJobs, initScheduledOtp} = require('./Controllers/schedulers.js');

const { isAdmin, isValidToken, isValidVendorToken, isAuthenticated } = require("./middleware/authMiddleware.js");
const { aadhaarSendingOTP, aadhaarVerifyingOTP } = require("./middleware/aadhaarVerification.js");
const { verifyDrivingLicense } = require("./middleware/drivingLicense.js");
const { passportVerification } = require("./middleware/passportVerification.js");

connectDatabase();
initScheduledJobs();
initScheduledOtp();
// passportVerification("");
// aadhaarSendingOTP("650490788146");
// aadhaarVerifyingOTP("TS-BMI-526501", 354207);
// verifyDrivingLicense("TS00820210004031","11-10-1999");

const app = express();

const store = new mongoDBSession({
  uri: process.env.MONGO_URI,
  collection: "userSessions",
})

app.use(session({
  secret: "thisIsSecretKeyForADDTHEADD#1",
  cookie: {
    maxAge: 1000 * 60 * 60 * 24 * 2
  },
  resave: false,
  saveUninitialized: false,
  store: store,
}));

app.use(flash());
app.use(fileUpload({
  limits: { fileSize: 200 * 1024 * 1024 }, // 50MB limit
}));

app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.json({ limit: '50mb' }));


const corsOptions = {
  origin: "*",
  methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
  preflightContinue: false,
  optionsSuccessStatus: 204,
};
app.use(cors(corsOptions)); // Use the cors middleware with your options

//TEMPLATE ENGINE
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "hbs");
app.engine("html", hbs.__express);
app.use(express.static(path.join(__dirname, "public")));
app.use('/images', express.static(path.join(__dirname, "images")));
hbs.registerPartials(path.join(__dirname, "views", "partials"));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

hbs.registerHelper("DateTime", function (value) {
  return value.toLocaleString();
});
hbs.registerHelper("DateTime2", function (value) {
  if (!value) return '';
  let year = value.getFullYear().toString();
  let month = (value.getMonth() + 1).toString().padStart(2, '0');
  let day = value.getDate().toString().padStart(2, '0');
  let hours = value.getHours().toString().padStart(2, '0');
  let minutes = value.getMinutes().toString().padStart(2, '0');

  let formattedDateTime = `${year}-${month}-${day}T${hours}:${minutes}`;
  return formattedDateTime;
});
hbs.registerPartials(path.join(process.cwd(), 'views/partials'));

hbs.registerHelper('inc', function (value, options) {
  return parseInt(value) + 1;
  //Hello Test 
});

hbs.registerHelper('eq', function (arg1, arg2, options) {
  return arg1 === arg2 ? options.fn(this) : options.inverse(this);
});
hbs.registerHelper('eql', function (a, b) {
  return a === b;
});

hbs.registerHelper("i", function (value) {
  return parseInt(value) + 1;
});
hbs.registerHelper('ifEquals', function (arg1, arg2, options) {
  return (arg1 == arg2) ? options.fn(this) : options.inverse(this);
});

hbs.registerHelper('if_eq', function (a, b, options) {
  if (a == b) {
    return options.fn(this);
  } else {
    return options.inverse(this);
  }
});

hbs.registerHelper("diffForHumans", function (value) {
  return value.toLocaleString();
});

// const headerPartial = fs.readFileSync(path.join(__dirname, 'views', 'partials', 'Header.hbs'), 'utf8');
// hbs.registerPartial('Header', headerPartial);

hbs.registerHelper("convertPrice", function (value) {
  if (value.length < 4) {
    return value;
  }

  if (value.length == 4) {
    return parseInt(value) / 1000 + ' K';
  }
  if (value.length == 5) {
    return parseInt(value) / 1000 + ' K';
  }
  if (value.length == 6) {
    return parseInt(value) / 100000 + ' Lacs';
  }
  if (value.length == 7) {
    return parseInt(value) / 100000 + ' Lacs';
  }
  if (value.length == 8) {
    return parseInt(value) / 10000000 + ' Cr';
  }
  if (value.length == 9) {
    return parseInt(value) / 10000000 + ' Cr';
  }
});

const moment = require('moment');
const { aadhaarVerification } = require("./middleware/aadhaarVerification.js");

hbs.registerHelper('formatDate', function (date, format) {
  if (!date) return 'N/A';
  return moment(date).format(format);
});
hbs.registerHelper("eql", (a, b) => a === b);

app.get("/", async (req, res) => {
  return res.redirect("/auth/login")
})

//admin Routes
//admin auth routes
app.use("/auth", adminAuthRouter);
app.use("/admin", isAdmin, adminRouter);

//user routes
app.use('/api', UserRoutes);

//Movie routes
app.use('/api/movie', MovieRoutes);

app.use('/settings', docsRoutes);
app.use('/movietickets',MovieTicketsRoutes);

// //payment routes
// app.use('/api', PaymentRoutes)

// this is the route for the home page
const port = process.env.PORT || 80;

app.listen(port, async (req, res) => {
  console.log(`Server is running on port ${port}`);
});

process.env.TZ = "Asia/Calcutta";