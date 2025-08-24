import mongoose from 'mongoose';

const SpareSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Spare name is required'],
    trim: true,
  },
  image: {
    type: String,
    required: [true, 'Spare image is required'],
  },
  price: {
    type: Number,
    required: [true, 'Spare price is required'],
    min: [0, 'Price cannot be negative'],
  },
  stock: {
    type: Number,
    required: [true, 'Stock quantity is required'],
    min: [0, 'Stock cannot be negative'],
    default: 0,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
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
