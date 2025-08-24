import mongoose from 'mongoose';

const SpareSerialSchema = new mongoose.Schema({
  spare: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Spare',
    required: [true, 'Spare reference is required'],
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

// Create compound unique index to prevent duplicate serial numbers for the same spare
SpareSerialSchema.index({ spare: 1, serialNumber: 1 }, { unique: true });

// Create global unique index for serial numbers across all spares
SpareSerialSchema.index({ serialNumber: 1 }, { unique: true });

// Add text index for searching
SpareSerialSchema.index({ serialNumber: 'text' });

// Add index for efficient queries
SpareSerialSchema.index({ spare: 1, isActive: 1 });
SpareSerialSchema.index({ createdBy: 1 });

// Custom validation to ensure serial number format
SpareSerialSchema.pre('save', function(next) {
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

export default mongoose.models.SpareSerial || mongoose.model('SpareSerial', SpareSerialSchema);
