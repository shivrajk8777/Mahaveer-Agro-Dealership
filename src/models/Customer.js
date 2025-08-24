import mongoose from 'mongoose';

const CustomerSchema = new mongoose.Schema(
  {
    dealerId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Dealer', 
      required: true,
      index: true 
    },
    fullName: { type: String, required: true },
    mobile: { type: String, required: true },
    email: { type: String, lowercase: true },
    address: { type: String, required: true },
    city: { type: String },
    state: { type: String },
    pincode: { type: String },
    registrationDate: { type: Date, default: Date.now },
    isActive: { 
      type: Boolean, 
      default: true,
      index: true 
    }
  },
  { timestamps: true }
);

export default mongoose.models.Customer || mongoose.model('Customer', CustomerSchema);
