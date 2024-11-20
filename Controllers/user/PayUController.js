// const { generateHash } = require('../../utilis/payUutilis');
// const { payuBaseUrl, merchantKey, successUrl, failureUrl } = require('../../Config/payUConfig');
// const Subscription = require('../../Models/Subscription');

// module.exports = {
//     initiatePayment : async (req, res) => {
//         const { amount, firstname, email, phone, productinfo } = req.body;
      
//         const txnid = `txn_${new Date().getTime()}`;
//         const hash = generateHash({ txnid, amount, productinfo, firstname, email });
      
//         const payload = {
//           key: merchantKey,
//           txnid,
//           amount,
//           productinfo,
//           firstname,
//           email,
//           phone,
//           surl: successUrl,
//           furl: failureUrl,
//           hash,
//           service_provider: 'payu_paisa'
//         };
      
        
//         return res.status(200).json({
//           payuUrl: payuBaseUrl,
//           data: payload
//         });
//       },


//       verifyPayUHash : (params, salt) => {
//         const hashString = `${salt}|${params.status}|||||||||||${params.email}|${params.firstname}|${params.productinfo}|${params.amount}|${params.txnid}|${params.key}`;
//         const calculatedHash = crypto.createHash('sha512').update(hashString).digest('hex');
//         return calculatedHash === params.hash;
//       },


//       paymentCallback : async (req, res) => {
//         const { txnid, status, email, firstname, amount, productinfo, hash } = req.body;
        
//         if (verifyPayUHash(req.body, merchantSalt)) {
//           if (status === 'success') {
//             await Subscription.findOneAndUpdate(
//               { txnid },
//               { status: 'Paid', email, amount, txnid }
//             );
//             return res.status(200).json({ message: 'Payment successful' });
//           } else {
         
//             return res.status(400).json({ message: 'Payment failed' });
//           }
//         } else {
//           return res.status(400).json({ message: 'Invalid hash' });
//         }
//       }


      




// }