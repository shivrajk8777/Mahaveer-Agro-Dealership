import mongoose from 'mongoose';

const EmployeeRoleSchema = new mongoose.Schema({
  roleName: {
    type: String,
    required: [true, 'Role name is required'],
    unique: true,
    trim: true,
  },
  roleDescription: {
    type: String,
    required: [true, 'Role description is required'],
    trim: true,
  },
  websiteUser: {
    type: Boolean,
    default: false,
  },
  menuPermissions: {
    type: [String],
    default: [],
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
}, {
  timestamps: true,
});

// Add indexes
EmployeeRoleSchema.index({ roleName: 1 });
EmployeeRoleSchema.index({ isActive: 1 });

export default mongoose.models.EmployeeRole || mongoose.model('EmployeeRole', EmployeeRoleSchema);
