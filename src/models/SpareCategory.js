import mongoose from 'mongoose';

const SpareCategorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Category name is required'],
    trim: true,
    unique: true,
  },
  description: {
    type: String,
    trim: true,
    default: '',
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
SpareCategorySchema.index({ name: 'text' });
SpareCategorySchema.index({ isActive: 1 });

export default mongoose.models.SpareCategory || mongoose.model('SpareCategory', SpareCategorySchema);
