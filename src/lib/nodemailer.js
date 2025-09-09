import nodemailer from 'nodemailer';

export const transporter = nodemailer.createTransport({
    host: "smtpout.secureserver.net", // GoDaddy's SMTP host
    port: 465,                        // Secure port
    secure: true,                     // Use SSL
    auth: {
      user: process.env.EMAIL_USER || 'your-email@gmail.com', // your GoDaddy email
      pass: process.env.EMAIL_PASS || 'your-app-password',       // your GoDaddy email password
    },
  });