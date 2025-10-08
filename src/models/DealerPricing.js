import mongoose from 'mongoose';

const DealerPricingSchema = new mongoose.Schema({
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
  // Dealership pricing (for dealers/distributors)
  dealershipPrice: {
    type: Number,
    required: true,
    min: [0, 'Dealership price cannot be negative']
  },
  dealerPrice: {
    type: Number,
    required: true,
    min: [0, 'Dealer price cannot be negative'],
    validate: {
      validator: function(value) {
        return value <= this.dealershipPrice;
      },
      message: 'Dealer price cannot exceed dealership price'
    }
  },
  dealerDiscountedPrice: {
    type: Number,
    required: true,
    min: [0, 'Dealer discounted price cannot be negative'],
    validate: {
      validator: function(value) {
        return value <= this.dealerPrice;
      },
      message: 'Dealer discounted price cannot exceed dealer price'
    }
  },
  dealerDiscountPercentage: {
    type: Number,
    min: [0, 'Dealer discount percentage cannot be negative'],
    max: [100, 'Dealer discount percentage cannot exceed 100%'],
    default: 0
  },
  // Customer pricing (for direct company sales)
  customerPrice: {
    type: Number,
    required: true,
    min: [0, 'Customer price cannot be negative']
  },
  customerDiscountedPrice: {
    type: Number,
    required: true,
    min: [0, 'Customer discounted price cannot be negative'],
    validate: {
      validator: function(value) {
        return value <= this.customerPrice;
      },
      message: 'Customer discounted price cannot exceed customer price'
    }
  },
  customerDiscountPercentage: {
    type: Number,
    min: [0, 'Customer discount percentage cannot be negative'],
    max: [100, 'Customer discount percentage cannot exceed 100%'],
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

// Compound unique index to prevent duplicate pricing for same dealer-product combination
DealerPricingSchema.index({ dealerId: 1, productId: 1 }, { unique: true });

// Indexes for efficient queries
DealerPricingSchema.index({ dealerId: 1, isActive: 1 });
DealerPricingSchema.index({ productId: 1, isActive: 1 });
DealerPricingSchema.index({ createdBy: 1 });

export default mongoose.models.DealerPricing || mongoose.model('DealerPricing', DealerPricingSchema);
