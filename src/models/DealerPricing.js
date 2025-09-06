import mongoose from 'mongoose';

const DealerPricingSchema = new mongoose.Schema({
  dealer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Dealer',
    required: true,
    index: true
  },
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
    index: true
  },
  basePrice: {
    type: Number,
    required: true,
    min: [0, 'Base price cannot be negative'],
    // Base price is read-only and comes from the product's price
    // This field is automatically set when creating/updating pricing
  },
  dealerPrice: {
    type: Number,
    required: true,
    min: [0, 'Dealer price cannot be negative'],
    validate: {
      validator: function(value) {
        return value <= this.basePrice;
      },
      message: 'Dealer price cannot exceed base price'
    }
  },
  distributorPrice: {
    type: Number,
    required: true,
    min: [0, 'Distributor price cannot be negative'],
    validate: {
      validator: function(value) {
        return value <= this.basePrice;
      },
      message: 'Distributor price cannot exceed base price'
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
  distributorDiscountedPrice: {
    type: Number,
    required: true,
    min: [0, 'Distributor discounted price cannot be negative'],
    validate: {
      validator: function(value) {
        return value <= this.distributorPrice;
      },
      message: 'Distributor discounted price cannot exceed distributor price'
    }
  },
  dealerDiscountPercentage: {
    type: Number,
    min: [0, 'Dealer discount percentage cannot be negative'],
    max: [100, 'Dealer discount percentage cannot exceed 100%'],
    default: 0
  },
  distributorDiscountPercentage: {
    type: Number,
    min: [0, 'Distributor discount percentage cannot be negative'],
    max: [100, 'Distributor discount percentage cannot exceed 100%'],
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
DealerPricingSchema.index({ dealer: 1, product: 1 }, { unique: true });

// Indexes for efficient queries
DealerPricingSchema.index({ dealer: 1, isActive: 1 });
DealerPricingSchema.index({ product: 1, isActive: 1 });
DealerPricingSchema.index({ createdBy: 1 });

export default mongoose.models.DealerPricing || mongoose.model('DealerPricing', DealerPricingSchema);
