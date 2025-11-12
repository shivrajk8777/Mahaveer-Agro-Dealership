import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from '@/lib/mongoose';
import cloudinary from '@/lib/cloudinary';
import Dealer from '@/models/Dealer';
import User from '@/models/User';
import ProductApplication from '@/models/ProductApplication';
import { signJwt } from '@/lib/jwt';
import { transporter } from '@/lib/nodemailer';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request) {
  try {
    await connectToDatabase();

    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json({ success: false, message: 'Content-Type must be multipart/form-data' }, { status: 400 });
    }

    const form = await request.formData();

    // Check if this is admin-created (no password required)
    const isAdminCreated = form.get('adminCreated') === 'true';

    const baseRequiredFields = [
      'name','phone','email','country','state','pincode','address',
      'company','gst','pan','aadhar','role'
    ];
    
    // Only require password fields if not admin-created
    const requiredFields = isAdminCreated 
      ? baseRequiredFields 
      : [...baseRequiredFields, 'password', 'confirmPassword'];

    for (const f of requiredFields) {
      if (!form.get(f)) {
        return NextResponse.json({ success: false, message: `Missing field: ${f}` }, { status: 400 });
      }
    }

    const name = form.get('name');
    const phone = form.get('phone');
    const email = String(form.get('email')).toLowerCase();
    const country = form.get('country');
    const state = form.get('state');
    const pincode = form.get('pincode');
    const address = form.get('address');
    const company = form.get('company');
    const gst = form.get('gst');
    const pan = form.get('pan');
    const aadhar = form.get('aadhar');
    const roleApplied = String(form.get('role') || '').toLowerCase();
    const password = form.get('password');
    const confirmPassword = form.get('confirmPassword');

    // Only validate password if not admin-created
    if (!isAdminCreated && password !== confirmPassword) {
      return NextResponse.json({ success: false, message: 'Passwords do not match' }, { status: 400 });
    }

    const existingUser = await User.findOne({ email }).lean();
    if (existingUser) {
      return NextResponse.json({ success: false, message: 'Email already in use' }, { status: 409 });
    }

    // Handle optional images
    const aadharFile = form.get('aadharCardFile');
    const panFile = form.get('panCardFile');
    const gstFile = form.get('gstCertificate');

    const uploadIfPresent = async (file) => {
      if (!file || typeof file === 'string') return null;
      // Only allow common image types for now
      const type = file.type || '';
      if (!/(png|jpg|jpeg)/i.test(type)) {
        throw new Error('Only image uploads are allowed');
      }
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const uploaded = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'dealers', resource_type: 'image' },
          (err, result) => {
            if (err) return reject(err);
            resolve(result);
          }
        );
        stream.end(buffer);
      });
      return uploaded?.secure_url || null;
    };

    const [aadharUrl, panUrl, gstUrl] = await Promise.all([
      uploadIfPresent(aadharFile),
      uploadIfPresent(panFile),
      uploadIfPresent(gstFile),
    ]);

    // For admin-created dealers, generate a readable temporary password
    // Generate a random 8-character password with letters and numbers
    const generateTempPassword = () => {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
      let tempPass = '';
      for (let i = 0; i < 8; i++) {
        tempPass += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return tempPass;
    };

    const tempPassword = isAdminCreated ? generateTempPassword() : null;
    const finalPassword = isAdminCreated 
      ? await bcrypt.hash(tempPassword, 10) 
      : await bcrypt.hash(password, 10);
    
    // Assign user role based on application: dealer or distributor
    const derivedRole = ['dealer', 'distributor'].includes(roleApplied) ? roleApplied : 'dealer';
    const user = await User.create({ name, email, password: finalPassword, role: derivedRole });

    const productRangeRaw = form.getAll('productRange');
    const productRange = Array.isArray(productRangeRaw) ? productRangeRaw.filter(id => id) : [];

    // Admin-created dealers are automatically approved
    const dealerStatus = isAdminCreated ? 'approved' : 'pending';

    const dealer = await Dealer.create({
      userId: user._id,
      name,
      email,
      phone,
      address,
      city: '',
      state,
      country,
      pincode,
      company,
      gst,
      pan,
      aadhar,
      roleApplied,
      productRange,
      documents: { aadharUrl, panUrl, gstUrl },
      status: dealerStatus,
    });

    // Create product applications for initial registration products
    // Admin-created dealers get auto-approved products
    if (productRange.length > 0) {
      const productApplications = productRange.map(productId => ({
        dealerId: dealer._id,
        productId,
        status: isAdminCreated ? 'approved' : 'pending',
        isInitialRegistration: true,
        reviewNotes: isAdminCreated 
          ? 'Auto-approved - Created by admin' 
          : 'Applied during initial dealership registration',
        ...(isAdminCreated && { 
          reviewedAt: new Date(),
          approvedPricing: {
            dealerPrice: 0,
            dealerDiscountedPrice: 0,
            dealerDiscountPercentage: 0
          }
        })
      }));

      await ProductApplication.insertMany(productApplications);
    }

    // Send email with login credentials for admin-created dealers
    if (isAdminCreated && tempPassword) {
      try {
        const loginUrl = `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/login`;
        
        const mailOptions = {
          from: process.env.EMAIL_USER,
          to: email,
          subject: 'Welcome to Mahaveer Agro Dealership - Your Login Credentials',
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
              <div style="background: linear-gradient(135deg, #ea580c 0%, #dc2626 100%); padding: 30px; border-radius: 10px 10px 0 0; text-align: center;">
                <h1 style="color: white; margin: 0; font-size: 28px;">Mahaveer Agro Dealership</h1>
                <p style="color: #fed7aa; margin: 10px 0 0 0; font-size: 14px;">Smart Solutions for Smart Farming</p>
              </div>
              
              <div style="background: white; padding: 40px; border-radius: 0 0 10px 10px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                <h2 style="color: #1f2937; margin-top: 0; font-size: 24px;">Welcome, ${name}! 🎉</h2>
                
                <p style="color: #4b5563; line-height: 1.6; font-size: 16px;">
                  Congratulations! Your ${roleApplied} account has been successfully created by our admin team.
                </p>
                
                <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 20px; margin: 25px 0; border-radius: 5px;">
                  <h3 style="color: #92400e; margin: 0 0 15px 0; font-size: 18px;">📧 Your Login Credentials</h3>
                  <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                      <td style="padding: 8px 0; color: #78350f; font-weight: 600; width: 40%;">Email:</td>
                      <td style="padding: 8px 0; color: #1f2937; font-family: monospace; background: white; padding: 8px 12px; border-radius: 4px;">${email}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; color: #78350f; font-weight: 600;">Password:</td>
                      <td style="padding: 8px 0; color: #1f2937; font-family: monospace; background: white; padding: 8px 12px; border-radius: 4px; font-weight: bold; letter-spacing: 1px;">${tempPassword}</td>
                    </tr>
                  </table>
                </div>
                
                <div style="background: #dbeafe; border-left: 4px solid #3b82f6; padding: 20px; margin: 25px 0; border-radius: 5px;">
                  <h3 style="color: #1e40af; margin: 0 0 10px 0; font-size: 16px;">🔒 Important Security Information</h3>
                  <ul style="color: #1e3a8a; margin: 0; padding-left: 20px; line-height: 1.8;">
                    <li>This is a <strong>temporary password</strong></li>
                    <li>Please change it immediately after your first login</li>
                    <li>Keep your credentials secure and confidential</li>
                    <li>Never share your password with anyone</li>
                  </ul>
                </div>
                
                <div style="text-align: center; margin: 30px 0;">
                  <a href="${loginUrl}" style="display: inline-block; background: linear-gradient(135deg, #ea580c 0%, #dc2626 100%); color: white; padding: 14px 40px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 6px rgba(234, 88, 12, 0.3);">
                    Login to Your Account →
                  </a>
                </div>
                
                <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin-top: 30px;">
                  <h3 style="color: #374151; margin: 0 0 15px 0; font-size: 16px;">📋 Account Details</h3>
                  <table style="width: 100%; color: #6b7280; font-size: 14px;">
                    <tr>
                      <td style="padding: 6px 0;"><strong>Name:</strong></td>
                      <td style="padding: 6px 0;">${name}</td>
                    </tr>
                    <tr>
                      <td style="padding: 6px 0;"><strong>Company:</strong></td>
                      <td style="padding: 6px 0;">${company}</td>
                    </tr>
                    <tr>
                      <td style="padding: 6px 0;"><strong>Role:</strong></td>
                      <td style="padding: 6px 0; text-transform: capitalize;">${roleApplied}</td>
                    </tr>
                    <tr>
                      <td style="padding: 6px 0;"><strong>Status:</strong></td>
                      <td style="padding: 6px 0;"><span style="background: #d1fae5; color: #065f46; padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 600;">Approved</span></td>
                    </tr>
                  </table>
                </div>
                
                <div style="margin-top: 30px; padding-top: 20px; border-top: 2px solid #e5e7eb;">
                  <p style="color: #6b7280; font-size: 14px; line-height: 1.6; margin: 0;">
                    If you have any questions or need assistance, please don't hesitate to contact our support team.
                  </p>
                </div>
              </div>
              
              <div style="text-align: center; padding: 20px; color: #9ca3af; font-size: 12px;">
                <p style="margin: 5px 0;">© ${new Date().getFullYear()} Mahaveer Agro Dealership. All rights reserved.</p>
                <p style="margin: 5px 0;">This is an automated email. Please do not reply to this message.</p>
              </div>
            </div>
          `,
          text: `
Welcome to Mahaveer Agro Dealership!

Dear ${name},

Congratulations! Your ${roleApplied} account has been successfully created.

YOUR LOGIN CREDENTIALS:
========================
Email: ${email}
Password: ${tempPassword}

IMPORTANT SECURITY INFORMATION:
- This is a temporary password
- Please change it immediately after your first login
- Keep your credentials secure and confidential
- Never share your password with anyone

Login URL: ${loginUrl}

ACCOUNT DETAILS:
================
Name: ${name}
Company: ${company}
Role: ${roleApplied}
Status: Approved

If you have any questions or need assistance, please contact our support team.

© ${new Date().getFullYear()} Mahaveer Agro Dealership. All rights reserved.
This is an automated email. Please do not reply to this message.
          `
        };

        await transporter.sendMail(mailOptions);
        console.log(`✅ Login credentials email sent to ${email}`);
      } catch (emailError) {
        console.error('❌ Failed to send email:', emailError);
        // Don't fail the registration if email fails, just log it
      }
    }

    // Only generate token for self-registered dealers
    const token = isAdminCreated 
      ? null 
      : await signJwt({ id: String(user._id), email: user.email, name: user.name, role: user.role });

    return NextResponse.json({ 
      success: true, 
      ...(token && { token }), 
      dealer: { id: String(dealer._id), status: dealer.status },
      ...(isAdminCreated && { message: 'Dealer registered successfully. Login credentials have been sent to their email.' })
    }, { status: 201 });
  } catch (err) {
    console.error('Dealer register error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
