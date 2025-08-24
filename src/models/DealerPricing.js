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
