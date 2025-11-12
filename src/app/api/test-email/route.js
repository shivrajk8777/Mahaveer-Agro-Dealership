import { NextResponse } from 'next/server';
import { transporter } from '@/lib/nodemailer';

export async function POST(request) {
  try {
    console.log('🚀 Starting email test...');
    
    const { to, subject, message } = await request.json();

    // Default values if not provided
    const testTo = to || 'test@example.com';
    const testSubject = subject || 'Test Email from Mahaveer Agro Dealership';
    const testMessage = message || 'This is a test email to verify nodemailer configuration.';

    console.log('📧 Email Configuration:');
    console.log('- Host:', process.env.EMAIL_USER ? 'smtpout.secureserver.net' : 'Not configured');
    console.log('- Port: 465');
    console.log('- Secure: true');
    console.log('- From:', process.env.EMAIL_USER || 'Not configured');
    console.log('- To:', testTo);
    console.log('- Subject:', testSubject);

    // Check if email credentials are configured
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.error('❌ Email credentials not configured!');
      console.log('Please set EMAIL_USER and EMAIL_PASS environment variables');
      return NextResponse.json({
        success: false,
        message: 'Email credentials not configured. Please set EMAIL_USER and EMAIL_PASS environment variables.',
        config: {
          EMAIL_USER: process.env.EMAIL_USER ? 'Set' : 'Not set',
          EMAIL_PASS: process.env.EMAIL_PASS ? 'Set' : 'Not set'
        }
      }, { status: 500 });
    }

    console.log('✅ Email credentials found');
    console.log('📤 Attempting to send email...');

    // Create email options
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: testTo,
      subject: testSubject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #ea580c; margin: 0;">Mahaveer Agro Dealership</h1>
            <p style="color: #666; margin: 5px 0;">Smart Solutions for Smart Farming</p>
          </div>
          
          <div style="background: #f8f9fa; padding: 30px; border-radius: 10px; margin-bottom: 20px;">
            <h2 style="color: #333; margin-top: 0;">Email Test Successful! 🎉</h2>
            <p style="color: #666; line-height: 1.6;">
              <strong>Congratulations!</strong> Your nodemailer configuration is working correctly.
            </p>
            <p style="color: #666; line-height: 1.6;">
              <strong>Test Message:</strong> ${testMessage}
            </p>
            
            <div style="background: #e7f3ff; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h3 style="color: #0066cc; margin: 0 0 10px 0;">Test Details:</h3>
              <ul style="color: #666; margin: 0; padding-left: 20px;">
                <li>Sent at: ${new Date().toLocaleString()}</li>
                <li>From: ${process.env.EMAIL_USER}</li>
                <li>To: ${testTo}</li>
                <li>SMTP Host: smtpout.secureserver.net</li>
                <li>Port: 465 (SSL)</li>
              </ul>
            </div>
            
            <p style="color: #666; line-height: 1.6;">
              Your email system is ready for production use! 🚀
            </p>
          </div>
          
          <div style="text-align: center; color: #999; font-size: 12px;">
            <p>© 2024 Mahaveer Agro Dealership. All rights reserved.</p>
            <p>This is a test email sent via API</p>
          </div>
        </div>
      `,
      text: `
        Mahaveer Agro Dealership - Email Test
        
        Email Test Successful!
        
        Congratulations! Your nodemailer configuration is working correctly.
        
        Test Message: ${testMessage}
        
        Test Details:
        - Sent at: ${new Date().toLocaleString()}
        - From: ${process.env.EMAIL_USER}
        - To: ${testTo}
        - SMTP Host: smtpout.secureserver.net
        - Port: 465 (SSL)
        
        Your email system is ready for production use!
        
        © 2024 Mahaveer Agro Dealership. All rights reserved.
        This is a test email sent via API
      `
    };

    console.log('📋 Mail options prepared');

    // Send the email
    const info = await transporter.sendMail(mailOptions);

    console.log('✅ Email sent successfully!');
    console.log('📊 Email Info:');
    console.log('- Message ID:', info.messageId);
    console.log('- Response:', info.response);
    console.log('- Accepted:', info.accepted);
    console.log('- Rejected:', info.rejected);

    return NextResponse.json({
      success: true,
      message: 'Test email sent successfully!',
      emailInfo: {
        messageId: info.messageId,
        response: info.response,
        accepted: info.accepted,
        rejected: info.rejected,
        to: testTo,
        subject: testSubject,
        sentAt: new Date().toISOString()
      },
      config: {
        host: 'smtpout.secureserver.net',
        port: 465,
        secure: true,
        from: process.env.EMAIL_USER
      }
    });

  } catch (error) {
    console.error('❌ Email test failed!');
    console.error('Error details:', error);
    console.error('Error message:', error.message);
    console.error('Error code:', error.code);
    
    // Provide specific error guidance
    let errorGuidance = '';
    if (error.code === 'EAUTH') {
      errorGuidance = 'Authentication failed. Please check your EMAIL_USER and EMAIL_PASS credentials.';
    } else if (error.code === 'ECONNECTION') {
      errorGuidance = 'Connection failed. Please check your internet connection and SMTP settings.';
    } else if (error.code === 'ETIMEDOUT') {
      errorGuidance = 'Connection timed out. Please check your network connection.';
    } else {
      errorGuidance = 'Please check your email configuration and try again.';
    }

    return NextResponse.json({
      success: false,
      message: 'Failed to send test email',
      error: {
        message: error.message,
        code: error.code,
        guidance: errorGuidance
      },
      config: {
        EMAIL_USER: process.env.EMAIL_USER ? 'Set' : 'Not set',
        EMAIL_PASS: process.env.EMAIL_PASS ? 'Set' : 'Not set',
        host: 'smtpout.secureserver.net',
        port: 465,
        secure: true
      }
    }, { status: 500 });
  }
}

// GET endpoint for simple test without parameters
export async function GET() {
  try {
    console.log('🚀 Starting simple email test (GET request)...');
    
    // Check if email credentials are configured
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.error('❌ Email credentials not configured!');
      return NextResponse.json({
        success: false,
        message: 'Email credentials not configured',
        config: {
          EMAIL_USER: process.env.EMAIL_USER ? 'Set' : 'Not set',
          EMAIL_PASS: process.env.EMAIL_PASS ? 'Set' : 'Not set'
        }
      }, { status: 500 });
    }

    console.log('✅ Email credentials found');
    console.log('📤 Sending simple test email...');

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: 'churamani4321@gmail.com', // Send to self for testing
      subject: 'Simple Email Test - Mahaveer Agro Dealership',
      html: `
        <h2>Email Test Successful! ✅</h2>
        <p>Your nodemailer configuration is working correctly.</p>
        <p><strong>Sent at:</strong> ${new Date().toLocaleString()}</p>
        <p><strong>From:</strong> ${process.env.EMAIL_USER}</p>
        <p>This is a simple test email sent via GET request.</p>
      `,
      text: `
        Email Test Successful!
        
        Your nodemailer configuration is working correctly.
        Sent at: ${new Date().toLocaleString()}
        From: ${process.env.EMAIL_USER}
        
        This is a simple test email sent via GET request.
      `
    };

    const info = await transporter.sendMail(mailOptions);

    console.log('✅ Simple test email sent successfully!');
    console.log('📊 Message ID:', info.messageId);

    return NextResponse.json({
      success: true,
      message: 'Simple test email sent successfully!',
      messageId: info.messageId,
      sentTo: process.env.EMAIL_USER,
      sentAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Simple email test failed!');
    console.error('Error:', error.message);

    return NextResponse.json({
      success: false,
      message: 'Failed to send simple test email',
      error: error.message
    }, { status: 500 });
  }
}
