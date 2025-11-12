import mongoose from 'mongoose';

const ProductSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ProductCategory',
    required: [true, 'Product category is required'],
  },
  image: {
    type: String,
    required: [true, 'Product image is required'],
  },
  description: {
    type: String,
    trim: true,
    default: '',
  },
  // Dealership pricing (for dealers/distributors)
  dealershipPrice: {
    type: Number,
    required: [true, 'Dealership price is required'],
    min: [0, 'Dealership price cannot be negative'],
  },
  dealershipDiscount: {
    type: Number,
    required: [true, 'Dealership discount is required'],
    min: [0, 'Dealership discount cannot be negative'],
    max: [100, 'Dealership discount cannot exceed 100%'],
    default: 0,
  },
  dealershipDiscountPrice: {
    type: Number,
    required: [true, 'Dealership discount price is required'],
    min: [0, 'Dealership discount price cannot be negative'],
  },
  // Customer pricing (for company's direct sales)
  customerPrice: {
    type: Number,
    required: [true, 'Customer price is required'],
    min: [0, 'Customer price cannot be negative'],
  },
  customerDiscount: {
    type: Number,
    required: [true, 'Customer discount is required'],
    min: [0, 'Customer discount cannot be negative'],
    max: [100, 'Customer discount cannot exceed 100%'],
    default: 0,
  },
  customerDiscountPrice: {
    type: Number,
    required: [true, 'Customer discount price is required'],
    min: [0, 'Customer discount price cannot be negative'],
  },
  // Tax information
  gst: {
    type: Number,
    required: [true, 'GST is required'],
    min: [0, 'GST cannot be negative'],
    max: [100, 'GST cannot exceed 100%'],
  },
  hsnCode: {
    type: String,
    required: [true, 'HSN Code is required'],
    trim: true,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'createdByModel',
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
    refPath: 'updatedByModel',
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
ProductSchema.index({ name: 'text' });
ProductSchema.index({ category: 1 });
ProductSchema.index({ createdBy: 1 });
ProductSchema.index({ isActive: 1 });

// Clear any existing model to prevent caching issues
if (mongoose.models.Product) {
  delete mongoose.models.Product;
}

export default mongoose.model('Product', ProductSchema);
