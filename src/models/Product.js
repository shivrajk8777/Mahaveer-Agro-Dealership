import mongoose from 'mongoose';

const ProductSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
  },
  image: {
    type: String,
    required: [true, 'Product image is required'],
  },
  basePrice: {
    type: Number,
    required: [true, 'Base price is required'],
    min: [0, 'Base price cannot be negative'],
  },
  baseDiscount: {
    type: Number,
    required: [true, 'Base discount is required'],
    min: [0, 'Base discount cannot be negative'],
    max: [100, 'Base discount cannot exceed 100%'],
    default: 0,
  },
  discountedPrice: {
    type: Number,
    required: [true, 'Discounted price is required'],
    min: [0, 'Discounted price cannot be negative'],
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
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

// Add index for efficient searching
ProductSchema.index({ name: 'text' });
ProductSchema.index({ createdBy: 1 });
ProductSchema.index({ isActive: 1 });

// Clear any existing model to prevent caching issues
if (mongoose.models.Product) {
  delete mongoose.models.Product;
}

export default mongoose.model('Product', ProductSchema);
