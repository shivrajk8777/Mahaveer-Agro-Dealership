import mongoose from 'mongoose';

const EnquiryProductSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  productName: {
    type: String,
    trim: true,
  },
  quantity: {
    type: Number,
    required: true,
    default: 1,
    min: 1,
  },
  basePrice: {
    type: Number,
    required: true,
  },
  discountPercent: {
    type: Number,
    default: 0,
    min: 0,
    max: 100,
  },
  discountAmount: {
    type: Number,
    default: 0,
    min: 0,
  },
  finalPrice: {
    type: Number,
    required: true,
  },
}, { _id: false });

const EnquirySpareSchema = new mongoose.Schema({
  spare: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Spare',
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    default: 1,
    min: 1,
  },
  basePrice: {
    type: Number,
    required: true,
  },
  discountPercent: {
    type: Number,
    default: 0,
    min: 0,
    max: 100,
  },
  discountAmount: {
    type: Number,
    default: 0,
    min: 0,
  },
  finalPrice: {
    type: Number,
    required: true,
  },
}, { _id: false });

const EnquirySchema = new mongoose.Schema({
  enquiryNumber: {
    type: String,
    unique: true,
    required: true,
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
  },
  email: {
    type: String,
    required: false,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
  },
  alternativePhone: {
    type: String,
    required: false,
    trim: true,
  },
  address: {
    type: String,
    trim: true,
  },
  city: {
    type: String,
    trim: true,
  },
  state: {
    type: String,
    trim: true,
  },
  pincode: {
    type: String,
    trim: true,
  },
  status: {
    type: String,
    enum: ['assigned', 'pending', 'under-review', 'inprocess', 'deal-done', 'closed'],
    default: 'assigned',
  },
  message: {
    type: String,
    required: false,
    trim: true,
  },
  notes: {
    type: String,
    trim: true,
  },
  products: [EnquiryProductSchema],
  spares: [EnquirySpareSchema],
  advancePayment: {
    type: Number,
    default: 0,
    min: 0,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  remarks: {
    type: String,
    trim: true,
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

// Add indexes
EnquirySchema.index({ email: 1 });
EnquirySchema.index({ phone: 1 });
EnquirySchema.index({ status: 1 });
EnquirySchema.index({ priority: 1 });
EnquirySchema.index({ createdAt: -1 });
EnquirySchema.index({ isActive: 1 });

export default mongoose.models.Enquiry || mongoose.model('Enquiry', EnquirySchema);
