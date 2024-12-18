
const crypto = require('crypto');
const nodemailer = require('nodemailer');


const generateRandomPassword = async () => {
    return new Promise((resolve) => {
        const upperCaseChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        const lowerCaseChars = "abcdefghijklmnopqrstuvwxyz";
        const numberChars = "0123456789";
        const specialChars = "!@#$%^&*()_+[]{}|;:,.<>?";
        const getRandomChar = (charSet) => charSet[Math.floor(Math.random() * charSet.length)];
        let password = '';
        password += getRandomChar(upperCaseChars);  
        password += getRandomChar(lowerCaseChars);  
        password += getRandomChar(numberChars);     
        password += getRandomChar(specialChars);    

        const allChars = upperCaseChars + lowerCaseChars + numberChars + specialChars;
        while (password.length < 12) {
            password += getRandomChar(allChars);
        }

        // Shuffle password to ensure randomness
        password = password.split('').sort(() => Math.random() - 0.5).join('');
        resolve(password);
    });
};


const sendMailCredentials = async (email, username, password) => {
    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: "yarishhh340@gmail.com",
            pass: "rcmb xxzb lqmn uhpq"
        }
    });
    const mailOptions = {
        from:"yarishhh340@gmail.com",
        to: email,
        subject: "Your Account Credentials",
        html: `
            <div style="background-color:#f4f4f4; padding:20px; font-family:Arial, sans-serif;">
                <div style="max-width:600px; margin:auto; background-color:white; padding:20px; border-radius:10px; box-shadow:0px 0px 10px rgba(0, 0, 0, 0.1);">
                    <h2 style="color:#333; text-align:center;">Your Account Credentials</h2>
                    <p style="font-size:16px; color:#555;">
                        Dear ${username},
                    </p>
                    <p style="font-size:16px; color:#555;">
                        Here are your login credentials for your account:
                    </p>
                    <div style="background-color:#f9f9f9; padding:15px; text-align:center; font-size:18px; font-weight:bold; border-radius:5px; margin:20px 0;">
                        Username: <span style="color:#333;">${username}</span><br>
                        Password: <span style="color:#333;">${password}</span>
                    </div>
                    <p style="font-size:14px; color:#777;">
                        We recommend changing your password after your first login.
                    </p>
                    <p style="font-size:14px; color:#777;">
                        Best regards,<br>HEALR CONNECT
                    </p>
                </div>
            </div>`,
    };
    await transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
            console.log(`Error while sending email to ${email}`, error);
            return false;
        }
    });
    return true;
};


module.exports = {
    generateRandomPassword,
    sendMailCredentials
}

