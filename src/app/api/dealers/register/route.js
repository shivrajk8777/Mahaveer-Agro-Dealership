import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from '@/lib/mongoose';
import cloudinary from '@/lib/cloudinary';
import Dealer from '@/models/Dealer';
import User from '@/models/User';
import ProductApplication from '@/models/ProductApplication';
import { signJwt } from '@/lib/jwt';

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

    const requiredFields = [
      'name','phone','email','country','state','pincode','address',
      'company','gst','pan','aadhar','role','password','confirmPassword'
    ];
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

    if (password !== confirmPassword) {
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

    const hash = await bcrypt.hash(password, 10);
    // Assign user role based on application: dealer or distributor
    const derivedRole = ['dealer', 'distributor'].includes(roleApplied) ? roleApplied : 'dealer';
    const user = await User.create({ name, email, password: hash, role: derivedRole });

    const productRangeRaw = form.getAll('productRange');
    const productRange = Array.isArray(productRangeRaw) ? productRangeRaw.filter(id => id) : [];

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
      status: 'pending',
    });

    // Create product applications for initial registration products (all pending)
    if (productRange.length > 0) {
      const productApplications = productRange.map(productId => ({
        dealerId: dealer._id,
        productId,
        status: 'pending', // All products start as pending
        isInitialRegistration: true,
        reviewNotes: 'Applied during initial dealership registration'
      }));

      await ProductApplication.insertMany(productApplications);
    }

    const token = await signJwt({ id: String(user._id), email: user.email, name: user.name, role: user.role });

    return NextResponse.json({ success: true, token, dealer: { id: String(dealer._id), status: dealer.status } }, { status: 201 });
  } catch (err) {
    console.error('Dealer register error:', err);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
