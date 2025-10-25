import mongoose from 'mongoose';

const SpareSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Spare name is required'],
    trim: true,
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SpareCategory',
    required: [true, 'Spare category is required'],
  },
  image: {
    type: String,
    required: [true, 'Spare image is required'],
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
  price: {
    type: Number,
    min: [0, 'Price cannot be negative'],
  },
  stock: {
    type: Number,
    required: false,
    min: [0, 'Stock cannot be negative'],
    default: 0,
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
SpareSchema.index({ name: 'text' });
SpareSchema.index({ createdBy: 1 });
SpareSchema.index({ isActive: 1 });

export default mongoose.models.Spare || mongoose.model('Spare', SpareSchema);
