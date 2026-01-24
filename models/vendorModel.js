import mongoose from "mongoose";

const vendorSchema = new mongoose.Schema(
  {
    vendorName: { type: String, required: true, trim: true },
    ownerName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, required: true },
    password: { type: String, required: true },

    logo: { type: String, required: true },
    panNumber:{type:String},
    gstNumber:{type:String},
    address: {
      street: String,
      city: String,
      state: String,
      pincode: String,
      country: { type: String, default: "india" },
    },

    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },

    commissionPercentage: { type: Number, default: 10 },

    bankDetails: {
  bankName: {
    type: String,
  },
  accountNumber: {
    type: String,
  },
  ifsc: {
    type: String,
    
  }
},

    products: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],

    resetAllowed: { type: Boolean, default: false },
    role: { type: String, default: "vendor" },
  },
  { timestamps: true }
);

const vendorModel =
  mongoose.models.Vendor || mongoose.model("Vendor", vendorSchema);

export default vendorModel;
