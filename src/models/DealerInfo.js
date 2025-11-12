import mongoose from 'mongoose';

const DealerInfoSchema = new mongoose.Schema({
  // Basic Information
  dealerShopName: {
    type: String,
    required: [true, 'Dealer shop name is required'],
    trim: true,
  },
  ownerManagerName: {
    type: String,
    required: [true, 'Owner/Manager name is required'],
    trim: true,
  },
  address: {
    type: String,
    required: [true, 'Address is required'],
    trim: true,
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
  },
  mobileNo: {
    type: String,
    required: [true, 'Mobile number is required'],
    trim: true,
  },
  alternateNumber: {
    type: String,
    trim: true,
  },
  state: {
    type: String,
    required: [true, 'State is required'],
  },
  city: {
    type: String,
    required: [true, 'City is required'],
  },
  pinCode: {
    type: String,
    required: [true, 'Pin code is required'],
    trim: true,
  },

  // Business Profile
  franchiseType: {
    type: String,
    enum: ['Franchised Free', 'Type of Business', 'Dealership', ''],
    default: '',
  },
  typeOfBusiness: {
    type: String,
  },
  dealership: {
    type: String,
  },
  businessRange: {
    type: String,
  },
  noOfEmployees: {
    type: Number,
    min: 0,
  },

  // Market Coverage
  marketCoverageArea: {
    type: String,
  },
  workingWithCompanyYears: {
    type: Number,
    min: 0,
  },
  customerBaseApprox: {
    type: Number,
    min: 0,
  },

  // Infrastructure
  showroom: {
    type: String,
    enum: ['Yes', 'No', ''],
    default: '',
  },
  workshopServiceFacility: {
    type: String,
    enum: ['Yes', 'No', ''],
    default: '',
  },
  sparePartsAvailability: {
    type: String,
    enum: ['Yes', 'No', ''],
    default: '',
  },
  godownWarehouseSpace: {
    type: String,
  },

  // Competitor Products Detail
  competitorProducts: [{
    productName: String,
    companyName: String,
    purchasingPrice: Number,
    use: String,
    weight: String,
  }],
  competitorNameAndAddress: {
    type: String,
  },

  // Interest in Products
  interestedProducts: {
    type: String,
  },
  interestedProductsList: [{
    type: String,
  }],

  // Dealer Perception
  dealerPerception: {
    type: String,
  },

  // Remarks
  remarks: {
    type: String,
  },

  // Quote Signature
  quoteSignature: {
    type: String,
  },
  executiveName: {
    type: String,
  },
  executiveSignature: {
    type: String,
  },
  date: {
    type: Date,
    default: Date.now,
  },

  // Tracking
  collectedBy: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'collectedByModel',
    required: true,
  },
  collectedByModel: {
    type: String,
    required: false,
    enum: ['User', 'Employee'],
    default: 'Employee',
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'updatedByModel',
  },
  updatedByModel: {
    type: String,
    enum: ['User', 'Employee'],
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

// Add indexes for efficient searching
DealerInfoSchema.index({ dealerShopName: 'text', ownerManagerName: 'text' });
DealerInfoSchema.index({ mobileNo: 1 });
DealerInfoSchema.index({ state: 1, city: 1 });
DealerInfoSchema.index({ collectedBy: 1 });
DealerInfoSchema.index({ isActive: 1 });

export default mongoose.models.DealerInfo || mongoose.model('DealerInfo', DealerInfoSchema);
