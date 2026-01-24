

import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true
    },

    password: { type: String, required: true },

    cartData: { 
      type: Object, 
      default: {} 
    },

    resetAllowed: {
      type: Boolean,
      default: false
    }
  },
  { 
    minimize: false,   
    timestamps: true 
  }
);

mongoose.models = {};
const userModel = mongoose.model("user", userSchema);

export default userModel;
