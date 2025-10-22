import mongoose from 'mongoose';

const OrderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      unique: true,
      index: true,
      default: function() {
        const timestamp = Date.now().toString().slice(-6);
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        return `ORD-${timestamp}${random}`;
      }
    },
    dealerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dealer',
      required: true,
      index: true
    },
    dealerName: {
      type: String,
      required: true
    },
    dealerLocation: {
      type: String,
      required: true
    },
    items: [{
      productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
      },
      productName: {
        type: String,
        required: true
      },
      quantity: {
        type: Number,
        required: true,
        min: 1
      },
      unitPrice: {
        type: Number,
        required: true
      },
      totalPrice: {
        type: Number,
        required: true
      }
    }],
    totalAmount: {
      type: Number,
      required: true
    },
    remarks: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'in_production', 'manufacturing_completed', 'dispatched', 'delivered'],
      default: 'pending',
      index: true
    },
    orderDate: {
      type: Date,
      default: Date.now
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    approvedAt: {
      type: Date
    },
    productionStartDate: {
      type: Date
    },
    manufacturingCompletedDate: {
      type: Date
    },
    dispatchedDate: {
      type: Date
    },
    deliveryDate: {
      type: Date
    },
    adminRemarks: {
      type: String,
      default: ''
    },
    paymentInfo: {
      screenshot: {
        type: String // URL to uploaded screenshot
      },
      transactionId: {
        type: String
      },
      paymentMethod: {
        type: String,
        enum: ['upi', 'bank', '']
      },
      paidAmount: {
        type: Number
      }
    },
    dispatchDetails: {
      transportName: String,
      driverName: String,
      driverMobile: String,
      vehicleNumber: String,
      lrNumber: String,
      distance: String,
      productSerials: [{
        serial: String,
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Product'
        },
        productName: String
      }]
    },
    ewayBillNo: {
      type: String,
      index: true
    },
    ewayBillDate: {
      type: String
    },
    ewayBillValidUpto: {
      type: String
    },
    ewayBillCancelled: {
      type: Boolean,
      default: false
    },
    ewayBillCancelDate: {
      type: String
    },
    ewayBillCancelReason: {
      type: String
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    }
  },
  { timestamps: true }
);

// OrderId is auto-generated using default function above

export default mongoose.models.Order || mongoose.model('Order', OrderSchema);
