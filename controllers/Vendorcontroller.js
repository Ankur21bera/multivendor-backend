import { v2 as cloudinary } from "cloudinary";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import validator from "validator";
import vendorModel from "../models/vendorModel.js";
import mongoose from "mongoose";
import productModel from "../models/productModel.js";
import orderModel from "../models/orderModel.js";


const createVendorToken = (vendorId) => {
  return jwt.sign(
    { vendorId, role: "vendor" },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};


export const registerVendor = async (req, res) => {
  try {
    const {
      vendorName,
      ownerName,
      email,
      phone,
      password,
      panNumber,
      gstNumber,
      commissionPercentage,
      bankDetails,
      address,
    } = req.body;

    if (!vendorName || !ownerName || !email || !phone || !password) {
      return res.json({
        success: false,
        message: "All required fields must be filled",
      });
    }

    const existingVendor = await vendorModel.findOne({ email });
    if (existingVendor) {
      return res.json({
        success: false,
        message: "Vendor already exists with this email",
      });
    }

    if (!req.file) {
      return res.json({
        success: false,
        message: "Vendor logo is required",
      });
    }

    const logoUpload = await cloudinary.uploader.upload(req.file.path, {
      folder: "vendors/logos",
    });

    const hashedPassword = await bcrypt.hash(password, 10);

    await vendorModel.create({
      vendorName,
      ownerName,
      email,
      phone,
      password: hashedPassword,
      logo: logoUpload.secure_url,
      panNumber,
      gstNumber,
      commissionPercentage,
      bankDetails: bankDetails ? JSON.parse(bankDetails) : {},
      address: address ? JSON.parse(address) : {},

    
      isVerified: false,
      isActive: false,
      role: "vendor",
    });

  
    return res.json({
      success: true,
      message:
        "Registration successful. Your account is under admin approval. Please wait for verification.",
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};





export const loginVendor = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.json({
        success: false,
        message: "Email and password are required",
      });
    }

    if (!validator.isEmail(email)) {
      return res.json({
        success: false,
        message: "Invalid email address",
      });
    }

    const vendor = await vendorModel.findOne({ email });
    if (!vendor) {
      return res.json({
        success: false,
        message: "Incorrect email or password",
      });
    }

    const isMatch = await bcrypt.compare(password, vendor.password);
    if (!isMatch) {
      return res.json({
        success: false,
        message: "Incorrect email or password",
      });
    }

    if (!vendor.isVerified) {
      return res.json({
        success: false,
        message: "Your account is pending admin approval",
      });
    }

    if (!vendor.isActive) {
      return res.json({
        success: false,
        message: "Vendor account is disabled",
      });
    }

    const token = createVendorToken(vendor._id);

    res.json({
      success: true,
      message: "Login successful",
      token,
      vendor: {
        _id: vendor._id,
        vendorName: vendor.vendorName,
        ownerName: vendor.ownerName,
        email: vendor.email,
        phone: vendor.phone,
        logo: vendor.logo,
        role: vendor.role,
      },
    });

  } catch (error) {
    console.log(error);
    res.json({
      success: false,
      message: error.message,
    });
  }
};


export const viewVendorProfile = async(req,res) => {
    try {
        const vendor = await vendorModel.findById(req.vendorId).select('-password');
        if(!vendor){
            return res.json({success:false,message:"Profile Is Not Found"})
        }
        res.json({success:true,vendor});
    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}


export const updateVendorProfile = async(req,res) => {
    try {
        const {vendorName,ownerName,phone,panNumber,gstNumber,commissionPercentage,bankDetails,address} = req.body;
        const vendor = await vendorModel.findById(req.vendorId);
        if(!vendor){
            return res.json({success:false,message:"Profile Is Not Found"})
        }
        if(vendorName) vendor.vendorName = vendorName;
        if(ownerName) vendor.ownerName = ownerName;
        if(phone) vendor.phone = phone;
        if(commissionPercentage !== undefined)
            vendor.commissionPercentage = commissionPercentage;
        if(bankDetails){
            vendor.bankDetails = JSON.parse(bankDetails);
        }
        if(address){
            vendor.address = JSON.parse(address);
        }
        if(req.file){
            const upload = await cloudinary.uploader.upload(req.file.path,{
                folder:"vendors/logos"
            })
            vendor.logo = upload.secure_url;
        }
        await vendor.save();
        res.json({success:true,message:"Profile Updated Successfully",vendor})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}

export const forgotvendorPassword = async(req,res) => {
    try {
        const {email} = req.body;
        if(!email){
            return res.json({success:false,message:"Please Enter Email Id"})
        }
        const vendor = await vendorModel.findOne({email})
        if(!vendor){
            return res.json({success:false,message:"Incorrect Email Id"})
        }
        vendor.resetAllowed = true;
        await vendor.save();
        res.json({success:true,message:"Password Is Reset Successfully Now You Can Enter New Password"})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}

export const resetVendorPassword = async(req,res) => {
    try {
        const {email,newPassword} = req.body;
        if(newPassword.length < 8) {
            return res.json({success:false,message:"Password must be at least 8 characters long"})
        }
        const vendor = await vendorModel.findOne({
            email,resetAllowed:true
        })
        if(!vendor){
            return res.json({success:false,message:"Email Id Is Wrong"})
        }
        const salt = await bcrypt.genSalt(10);
        vendor.password = await bcrypt.hash(newPassword,salt);
        vendor.resetAllowed = false;
        await vendor.save();
        res.json({success:true,message:"Password Reset Is Successfully You Can Now Login"})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}

export const vendorDashboard = async(req,res) => {
  try {
    const vendorId = new mongoose.Types.ObjectId(req.vendorId);
    const totalProducts = await productModel.countDocuments({
      vendor:vendorId
    })

    const deliveredOrders = await orderModel.find({status:"Delivered"}).populate("items.productId");
    let totalSoldQty = 0;
    let totalEarning = 0;

    deliveredOrders.forEach((order) => {
      order.items.forEach((item) => {
        if (
          item.productId &&
          item.productId.vendor.toString() === vendorId.toString()
        ) {
          totalSoldQty += item.quantity;
          totalEarning += item.productId.finalPrice * item.quantity;
        }
      });
    });

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    let monthlySold = 0;
    let monthlyEarning = 0;

    deliveredOrders.forEach((order) => {
      if (new Date(order.date) >= startOfMonth) {
        order.items.forEach((item) => {
          if (
            item.productId &&
            item.productId.vendor.toString() === vendorId.toString()
          ) {
            monthlySold += item.quantity;
            monthlyEarning += item.productId.finalPrice * item.quantity;
          }
        });
      }
    });

    res.json({success:true,stats:{totalProducts,totalSoldQty,totalEarning,monthlySold,monthlyEarning}})

  } catch (error) {
    console.log(error);
    res.json({success:false,message:error.message})
  }
}