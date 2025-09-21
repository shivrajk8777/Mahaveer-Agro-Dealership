import mongoose from 'mongoose';

const ProductApplicationSchema = new mongoose.Schema(
  {
    dealerId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Dealer', 
      required: true,
      index: true 
    },
    productId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Product', 
      required: true,
      index: true 
    },
    status: { 
      type: String, 
      enum: ['pending', 'approved', 'rejected'], 
      default: 'pending',
      index: true 
    },
    appliedAt: { 
      type: Date, 
      default: Date.now 
    },
    reviewedAt: { 
      type: Date 
    },
    reviewedBy: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User' 
    },
    reviewNotes: { 
      type: String 
    },
    // Track if this was applied during initial registration
    isInitialRegistration: { 
      type: Boolean, 
      default: false 
    },
    // Track if this was applied after registration
    isAdditionalApplication: { 
      type: Boolean, 
      default: false 
    },
    // Pricing information set during approval
    approvedPricing: {
      dealerPrice: { type: Number },
      distributorPrice: { type: Number },
      dealerDiscountedPrice: { type: Number },
      distributorDiscountedPrice: { type: Number },
      dealerDiscountPercentage: { type: Number },
      distributorDiscountPercentage: { type: Number }
    }
  },
  { timestamps: true }
);

// Compound index to prevent duplicate applications
ProductApplicationSchema.index({ dealerId: 1, productId: 1 }, { unique: true });

// Add indexes for efficient querying
ProductApplicationSchema.index({ status: 1, appliedAt: -1 });
ProductApplicationSchema.index({ dealerId: 1, status: 1 });

export default mongoose.models.ProductApplication || mongoose.model('ProductApplication', ProductApplicationSchema);
