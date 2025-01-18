const axios = require('axios');
const User = require('../Models/userModel')

// Function to generate a random 6-digit OTP
const generateOTP = () => Math.floor(100000 + Math.random() * 900000);

// Function to send OTP via SMS
async function sendOTP(toMobileNo) {
  let otp = generateOTP(); // Generate OTP dynamically
 if (toMobileNo == '8012981059' || toMobileNo == '8012981059') {
    otp = '123456'; // Return the fixed OTP for these numbers
  }
  const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // Set expiry to 10 minutes from now

  User.otp = otp;
  User.otp_expiry = otpExpiry;
  const apiUrl = 'http://login4.spearuc.com/MOBILE_APPS_API/sms_api.php';
  const params = {
    type: 'smsquicksend',
    authKey: 'GbdmTSsqJnDlk9Y9GkDk',
    sender: 'YAARIS',
    to_mobileno: toMobileNo,
    sms_text: `Dear user, Your OTP is ${otp}. Please verify. For your registration, it is valid for 10 minutes. YAARISHHH`,
    t_id: '1707171342391196572',
  };

  try {
    const response = await axios.get(apiUrl, { params });
    if (response.data.status === 'success') {
      console.log('OTP sent successfully');
      return otp; // Return OTP after successful SMS sending
    } else {
      console.error('Failed to send OTP:', response.data.Message);
      return null; // Return null if sending OTP fails
    }
  } catch (error) {
    console.error('Error sending OTP:', error.message);
    return null; // Return null if there is an error with the request
  }
}

module.exports = { sendOTP };
