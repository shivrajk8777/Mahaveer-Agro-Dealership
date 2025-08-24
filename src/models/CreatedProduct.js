import mongoose from 'mongoose';

const CreatedProductSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  productSerial: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true
  },
  spareParts: [{
    spareSerial: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    spareName: {
      type: String,
      required: true,
      trim: true
    }
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes
CreatedProductSchema.index({ productSerial: 1 }, { unique: true });
CreatedProductSchema.index({ createdBy: 1 });
CreatedProductSchema.index({ isActive: 1 });
CreatedProductSchema.index({ 'spareParts.spareSerial': 1 });

// Pre-save hook to ensure spare parts are unique across all products
CreatedProductSchema.pre('save', async function(next) {
  if (this.isModified('spareParts')) {
    const spareSerials = this.spareParts.map(sp => sp.spareSerial);
    
    // Check if any spare serial is already used in another product
    const existingProduct = await mongoose.model('CreatedProduct').findOne({
      _id: { $ne: this._id },
      'spareParts.spareSerial': { $in: spareSerials },
      isActive: true
    });
    
    if (existingProduct) {
      return next(new Error('One or more spare parts are already used in another product'));
    }
  }
  next();
});

// Pre-save hook to ensure productSerial is properly formatted
CreatedProductSchema.pre('save', function(next) {
  if (this.isModified('productSerial')) {
    // Ensure productSerial is a string and trim/uppercase it
    this.productSerial = String(this.productSerial).trim().toUpperCase();
  }
  next();
});

// Ensure we don't have multiple model definitions
const modelName = 'CreatedProduct';
const CreatedProduct = mongoose.models[modelName] || mongoose.model(modelName, CreatedProductSchema);

export default CreatedProduct;
