import mongoose from 'mongoose';

const SpareStockSchema = new mongoose.Schema({
  spare: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Spare',
    required: [true, 'Spare is required'],
  },
  // Serial number - one per entry (if item has serial number)
  serialNumber: {
    type: String,
    uppercase: true,
    trim: true,
  },
  // For items without serial numbers - always 1 per entry
  quantity: {
    type: Number,
    default: 1,
    min: [1, 'Quantity must be at least 1'],
  },
  origin: {
    type: String,
    enum: ['manufactured', 'purchased'],
    required: [true, 'Origin is required'],
  },
  date: {
    type: Date,
    required: [true, 'Date is required'],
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
  // Status for tracking
  status: {
    type: String,
    enum: ['in_stock', 'sold', 'damaged', 'returned'],
    default: 'in_stock',
  },
}, {
  timestamps: true,
});

// Add indexes for efficient searching
SpareStockSchema.index({ spare: 1 });
SpareStockSchema.index({ serialNumber: 1 });
SpareStockSchema.index({ origin: 1 });
SpareStockSchema.index({ createdBy: 1 });
SpareStockSchema.index({ isActive: 1 });
SpareStockSchema.index({ status: 1 });

// Unique index for serial numbers (if provided)
SpareStockSchema.index({ serialNumber: 1, spare: 1 }, { 
  unique: true, 
  sparse: true,
  partialFilterExpression: { serialNumber: { $exists: true, $ne: null } }
});

export default mongoose.models.SpareStock || mongoose.model('SpareStock', SpareStockSchema);
