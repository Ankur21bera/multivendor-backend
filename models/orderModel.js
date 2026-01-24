

import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  items: [
    {
      productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "product",
        required: true
      },
      size: {
        type: String,
        required: true
      },
      quantity: {
        type: Number,
        required: true
      }
    }
  ],

  amount: {
    type: Number,
    required: true
  },

  address: {
    type: Object,
    required: true
  },

  status: {
    type: String,
    default: "Order Placed",
    enum: [
      "Order Placed",
      "Processing",
      "Shipped",
      "Delivered",
      "Cancelled",
      "Return Requested",
      "Returned",
      "Refunded"
    ]
  },

  paymentMethod: {
    type: String,
    required: true
  },

  payment: {
    type: Boolean,
    default: false
  },

  paymentId: {
    type: String
  },

  refund: {
    type: Boolean,
    default: false
  },

  returnReason: {
    type: String
  },

  returnRequestedAt: {
    type: Date
  },

  returnedAt: {
    type: Date
  },

  adminCommission: {
  type: Number,
  default: 0
},

vendorEarning: {
  type: Number,
  default: 0
},

commissionSettled: {
  type: Boolean,
  default: false
},

  date: {
    type: Number,
    required: true
  }
});

const orderModel =
  mongoose.models.order || mongoose.model("order", orderSchema);

export default orderModel;
