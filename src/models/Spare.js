import mongoose from 'mongoose';

const SpareSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: [true, 'Product is required'],
  },
  spareCode: {
    type: String,
    required: [true, 'Spare code is required'],
    trim: true,
    unique: true,
  },
  name: {
    type: String,
    required: [true, 'Spare name is required'],
    trim: true,
  },
  image: {
    type: String,
  },
  dealerPrice: {
    type: Number,
    required: [true, 'Dealer price is required'],
    min: [0, 'Dealer price cannot be negative'],
  },
  dealerDiscount: {
    type: Number,
    default: 0,
    min: [0, 'Dealer discount cannot be negative'],
    max: [100, 'Dealer discount cannot exceed 100%'],
  },
  dealerDiscountPrice: {
    type: Number,
    required: [true, 'Dealer discount price is required'],
    min: [0, 'Dealer discount price cannot be negative'],
  },
  customerPrice: {
    type: Number,
    required: [true, 'Customer price is required'],
    min: [0, 'Customer price cannot be negative'],
  },
  customerDiscount: {
    type: Number,
    default: 0,
    min: [0, 'Customer discount cannot be negative'],
    max: [100, 'Customer discount cannot exceed 100%'],
  },
  customerDiscountPrice: {
    type: Number,
    required: [true, 'Customer discount price is required'],
    min: [0, 'Customer discount price cannot be negative'],
  },
  gst: {
    type: Number,
    required: [true, 'GST is required'],
    min: [0, 'GST cannot be negative'],
    max: [100, 'GST cannot exceed 100%'],
  },
  stock: {
    type: Number,
    required: false,
    min: [0, 'Stock cannot be negative'],
    default: 0,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User', // Changed from refPath to direct ref
    required: true,
  },
  createdByModel: {
    type: String,
    required: false,
    enum: ['User', 'Employee'],
    default: 'User',
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User', // Changed from refPath to direct ref
  },
  updatedByModel: {
    type: String,
    enum: ['User', 'Employee'],
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

// Add index for efficient searching
SpareSchema.index({ name: 'text' });
SpareSchema.index({ product: 1 });
SpareSchema.index({ createdBy: 1 });
SpareSchema.index({ isActive: 1 });

export default mongoose.models.Spare || mongoose.model('Spare', SpareSchema);
