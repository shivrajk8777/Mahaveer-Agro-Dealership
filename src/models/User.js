import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema(
  {
    // Common fields for all user types
    name: { type: String, trim: true }, // Used for admin/dealer/distributor
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ['admin', 'dealer', 'distributor', 'subadmin', 'manager', 'manufacturing_plant', 'crm', 'service_engineer', 'employee'],
      default: 'admin',
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },

    // Employee-specific fields (only used when role === 'employee')
    userName: {
      type: String,
      trim: true,
      sparse: true, // Allows null values, only enforces uniqueness on non-null values
      unique: true,
      index: true,
    },
    firstName: {
      type: String,
      trim: true,
    },
    lastName: {
      type: String,
      trim: true,
    },
    phoneNumber: {
      type: String,
      trim: true,
    },
    employeeRole: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmployeeRole',
    },

    // Audit fields
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    permissions: {
      dashboard: { type: Boolean, default: true },
      dealership: { type: Boolean, default: false },
      dealershipDetails: { type: Boolean, default: false },
      order: { type: Boolean, default: false },
      dealershipOrderRequest: { type: Boolean, default: false },
      viewOrderRequests: { type: Boolean, default: false },
      acceptOrderRequests: { type: Boolean, default: false },
      manufacturingOrders: { type: Boolean, default: false },
      dispatchedOrders: { type: Boolean, default: false },
      stock: { type: Boolean, default: false },
      managePartsStock: { type: Boolean, default: false },
      accounts: { type: Boolean, default: false },
      addTransaction: { type: Boolean, default: false },
      customer: { type: Boolean, default: false },
      customerRegistration: { type: Boolean, default: false },
      allCustomer: { type: Boolean, default: false },
      product: { type: Boolean, default: false },
      addProduct: { type: Boolean, default: false },
      allProduct: { type: Boolean, default: false },
      addProductSerialNumber: { type: Boolean, default: false },
      allProductSerialNumber: { type: Boolean, default: false },
      addSpare: { type: Boolean, default: false },
      allSpare: { type: Boolean, default: false },
      addSparePartsSerialNumber: { type: Boolean, default: false },
      allSparePartsSerialNumber: { type: Boolean, default: false },
      createProduct: { type: Boolean, default: false },
      allCreatedProduct: { type: Boolean, default: false },
      spare: { type: Boolean, default: false },
      manageUser: { type: Boolean, default: false },
      createUser: { type: Boolean, default: false },
      userList: { type: Boolean, default: false },
      search: { type: Boolean, default: false }
    },
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },
  },
  { timestamps: true }
);

// Clear the model cache to ensure new enum values are applied
if (mongoose.models.User) {
  delete mongoose.models.User;
}

export default mongoose.model('User', UserSchema);
