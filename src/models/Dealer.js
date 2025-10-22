import mongoose from 'mongoose';

const DealerSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, index: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    address2: { type: String },
    city: { type: String },
    state: { type: String },
    stateCode: { type: String }, // For E-way bill (e.g., '29' for Karnataka)
    country: { type: String },
    pincode: { type: String },
    company: { type: String, required: true },
    gst: { type: String, required: true }, // GSTIN
    gstin: { type: String }, // Alias for gst (for E-way bill compatibility)
    pan: { type: String, required: true },
    aadhar: { type: String, required: true },
    // store lowercase role to match API normalization
    roleApplied: { type: String, enum: ['dealer', 'distributor'], required: true, index: true },
    productRange: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    documents: {
      aadharUrl: String,
      panUrl: String,
      gstUrl: String,
    },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  },
  { timestamps: true }
);

export default mongoose.models.Dealer || mongoose.model('Dealer', DealerSchema);
