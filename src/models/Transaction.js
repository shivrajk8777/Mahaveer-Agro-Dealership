import mongoose from 'mongoose';

const TransactionSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      unique: true,
      index: true,
      default: function() {
        const timestamp = Date.now().toString().slice(-6);
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        return `TXN-${timestamp}${random}`;
      }
    },
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: true,
      index: true
    },
    category: {
      type: String,
      required: true,
      index: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    description: {
      type: String,
      required: true
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'bank_transfer', 'upi', 'cheque', 'card', 'other'],
      default: 'cash'
    },
    referenceNumber: {
      type: String,
      default: ''
    },
    relatedTo: {
      type: String,
      enum: ['order', 'dealer', 'customer', 'product', 'general'],
      default: 'general'
    },
    relatedId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'relatedTo'
    },
    relatedName: {
      type: String,
      default: ''
    },
    transactionDate: {
      type: Date,
      required: true,
      default: Date.now,
      index: true
    },
    attachments: [{
      url: String,
      fileName: String
    }],
    notes: {
      type: String,
      default: ''
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    }
  },
  { timestamps: true }
);

// Index for efficient querying by date range and type
TransactionSchema.index({ transactionDate: -1, type: 1 });
TransactionSchema.index({ category: 1, transactionDate: -1 });

export default mongoose.models.Transaction || mongoose.model('Transaction', TransactionSchema);


