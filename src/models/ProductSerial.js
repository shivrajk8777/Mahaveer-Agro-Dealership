import mongoose from 'mongoose';

const ProductSerialSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: [true, 'Product reference is required'],
  },
  serialNumber: {
    type: String,
    required: [true, 'Serial number is required'],
    trim: true,
    uppercase: true,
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

// Create compound unique index to prevent duplicate serial numbers for the same product
ProductSerialSchema.index({ product: 1, serialNumber: 1 }, { unique: true });

// Create global unique index for serial numbers across all products
ProductSerialSchema.index({ serialNumber: 1 }, { unique: true });

// Add text index for searching
ProductSerialSchema.index({ serialNumber: 'text' });

// Add index for efficient queries
ProductSerialSchema.index({ product: 1, isActive: 1 });
ProductSerialSchema.index({ createdBy: 1 });

// Custom validation to ensure serial number format
ProductSerialSchema.pre('save', function(next) {
  // Remove any whitespace and convert to uppercase
  this.serialNumber = this.serialNumber.trim().toUpperCase();
  
  // Optional: Add format validation (e.g., alphanumeric, minimum length)
  if (this.serialNumber.length < 3) {
    return next(new Error('Serial number must be at least 3 characters long'));
  }
  
  // Optional: Check for valid characters (alphanumeric only)
  if (!/^[A-Z0-9]+$/.test(this.serialNumber)) {
    return next(new Error('Serial number must contain only alphanumeric characters'));
  }
  
  next();
});

export default mongoose.models.ProductSerial || mongoose.model('ProductSerial', ProductSerialSchema);
