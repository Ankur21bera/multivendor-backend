import orderModel from "../models/orderModel.js";
import productModel from "../models/productModel.js";
import userModel from "../models/userModel.js"
import vendorModel from "../models/vendorModel.js";
import mongoose from "mongoose";



export const adminDashboardStats = async(req,res) => {
    try {
        const totalUsers = await userModel.countDocuments();
        const totalVendors = await vendorModel.countDocuments();
        const totalProducts = await productModel.countDocuments();
        const totalOrders = await orderModel.countDocuments();

        const revenueAgg = await orderModel.aggregate([
            {$match:{payment:true}},
            {
                $group:{
                    _id:null,
                    totalRevenue:{$sum:"$amount"}
                }
            }
        ]);

        const totalRevenue = revenueAgg[0]?.totalRevenue || 0;

        const orders = await orderModel.find({payment:true}).populate({path:"items.productId",populate:{path:"vendor",select:"commissionPercentage"}});
        let adminCommission = 0;

        orders.forEach(order => {
            order.items.forEach(item => {
                const product = item.productId;
                if(product && product.vendor){
                    const commissionPercent = product.vendor.commissionPercentage || 0;
                    adminCommission += (product.finalPrice * item.quantity * commissionPercent)/100;
                }
            })
        })

        const dailySales = await orderModel.aggregate([
            {
                $match:{payment:true,date:{$gte:Date.now() - 7 * 24 * 60 * 60 * 1000}}
            },
            {
                $group:{
                    _id: {
                        day:{$dayOfMonth:{$toDate:"$date"}},
                        month:{$month:{$toDate:"$date"}},
                        year:{$year:{$toDate:"$date"}}
                    },
                    total:{$sum:"$amount"}
                }
            },
            {$sort:{"_id.year":1,"_id.month":1,"_id.day":1}}
        ])

       const monthlySales = await orderModel.aggregate([
  {
    $match: {
      payment: true,
      date: {
        $gte: Date.now() - 12 * 30 * 24 * 60 * 60 * 1000
      }
    }
  },
  {
    $group: {
      _id: {
        month: { $month: { $toDate: "$date" } },
        year: { $year: { $toDate: "$date" } }
      },
      total: { $sum: "$amount" }
    }
  },
  { $sort: { "_id.year": 1, "_id.month": 1 } }
]);


        res.json({success:true,stats:{totalUsers,totalVendors,totalProducts,totalOrders,totalRevenue,adminCommission:Math.round(adminCommission)},charts:{dailySales,monthlySales}})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}

export const getAllVendors = async (req, res) => {
  try {
    const vendors = await vendorModel
      .find()
      .select("-password")
      .sort({ createdAt: -1 });

    res.json({ success: true, vendors });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

export const getVendorDetails = async(req,res) => {
    try {
        const vendor = await vendorModel.findById(req.params.vendorId).select("-password");
        if(!vendor){
            return res.json({success:false,message:"Vendor Not Found"})
        }
        const products = await productModel.find({vendor:vendor._id});
        res.json({success:true,vendor,productsCount:products})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}

export const approveRejectVendor = async(req,res) => {
    try {
        const {status} = req.body;
        const vendor = await vendorModel.findById(req.params.vendorId);
        if(!vendor){
            return res.json({success:false,message:"Vendor Is Not Found"})
        }
        vendor.isVerified = status === "approved"
        await vendor.save();
        res.json({success:true,message:`Vendor ${status} successfully`})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}

export const toggleVendorStatus = async(req,res) => {
    try {
        const vendor = await vendorModel.findById(req.params.vendorId);
        if(!vendor){
            return res.json({success:false,message:"Vendor Is not Found"})
        }
        vendor.isActive = !vendor.isActive;
        await vendor.save();
        res.json({success:true,message:vendor.isActive ? "Vendor Activated Successfully" : "Vendor Deactivated Successfully"})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}

export const getVendorSalesAndOrders = async (req, res) => {
  try {
    const vendorId = new mongoose.Types.ObjectId(req.params.vendorId);

    const orders = await orderModel
      .find({ status: "Delivered" })
      .populate("items.productId");

    let totalOrders = 0;
    let totalSales = 0;

    const vendorOrders = [];

    orders.forEach((order) => {
      let vendorAmount = 0;

      order.items.forEach((item) => {
        if (
          item.productId &&
          item.productId.vendor.toString() === vendorId.toString()
        ) {
          vendorAmount += item.productId.finalPrice * item.quantity;
        }
      });

      if (vendorAmount > 0) {
        totalOrders += 1;
        totalSales += vendorAmount;

        vendorOrders.push({
          orderId: order._id,
          amount: vendorAmount,
          date: order.date,
        });
      }
    });

    res.json({
      success: true,
      totalOrders,
      totalSales,
      vendorOrders,
    });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

export const getAllOrdersAdmin = async(req,res) => {
  try {
    const orders = await orderModel.find().populate("items.productId").sort({createdAt:-1});
    res.json({success:true,orders})
  } catch (error) {
    console.log(error);
    res.json({success:false,message:error.message})
  }
}

export const getSingleOrderAdmin = async(req,res) => {
  try {
    const order = await orderModel.findById(req.params.orderId).populate("items.productId");
    if(!order){
      return res.json({success:false,message:"Order Is Not Found"})
    }
    res.json({success:true,order})
  } catch (error) {
    console.log(error);
    res.json({success:false,message:error.message})
  }
}


export const calculateOrderCommission = async(req,res) => {
  try {
    const order = await orderModel.findById(req.params.orderId).populate("items.productId");
    if(!order){
      return res.json({success:false,message:"Order Is Not Found"})
    }
    if(order.status !== "Delivered"){
      return res.json({success:false,message:"Commission Only Calculate For Delivered Orders"})
    }
    let adminCommission = 0;
    let vendorEarning = 0;

    for(const item of order.items){
      const product = item.productId;
      if(!product) continue;

      const vendor = await vendorModel.findById(product.vendor);
      if(!vendor) continue;

      const totalPrice = product.finalPrice * item.quantity;
      const commission = (totalPrice * vendor.commissionPercentage) / 100;
      adminCommission += commission;
      vendorEarning += totalPrice - commission;
    }
    order.adminCommission = adminCommission;
    order.vendorEarning = vendorEarning;
    await order.save();
    res.json({success:true,adminCommission,vendorEarning})
  } catch (error) {
    console.log(error);
    res.json({success:false,message:error.message})
  }
}

export const getAdminCommissionReport = async(req,res) => {
  try {
    const orders = await orderModel.find({status:"Delivered"});
    let totalCommission = 0;
    orders.forEach((order)=>{
      totalCommission += order.adminCommission || 0;
    })
    res.json({success:true,totalCommission,totalOrders:orders.length})
  } catch (error) {
    console.log(error);
    res.json({success:false,message:error.message})
  }
}

export const getVendorEarnings = async (req, res) => {
  try {
    const vendorId = req.params.vendorId;
    const vendor = await vendorModel.findById(vendorId);
    if (!vendor) {
      return res.json({
        success: false,
        message: "Vendor not found",
      });
    }

    const orders = await orderModel
      .find({ status: "Delivered" })
      .populate("items.productId");

    let totalSales = 0;
    let totalCommission = 0;
    let vendorNetEarning = 0;

    orders.forEach((order) => {
      order.items.forEach((item) => {
        if (
          item.productId &&
          item.productId.vendor.toString() === vendorId.toString()
        ) {
          const price =
            item.productId.finalPrice * item.quantity;

          const commission =
            (price * vendor.commissionPercentage) / 100;

          totalSales += price;
          totalCommission += commission;
          vendorNetEarning += price - commission;
        }
      });
    });

    res.json({
      success: true,
      vendor: vendor.vendorName,
      commissionPercentage: vendor.commissionPercentage,
      totalSales,
      totalCommission,
      vendorNetEarning,
    });
  } catch (error) {
    console.log(error);
    res.json({
      success: false,
      message: error.message,
    });
  }
};

export const settleVendorPayment = async(req,res) => {
  try {
    const {orderId} = req.body;
    const order = await orderModel.findById(orderId);
    if(!order){
      return res.json({success:false,message:"Order Not Found"})
    }
    order.commissionSettled = true;
    await order.save();
    res.json({success:true,message:"Vendor Payment Settled"})
  } catch (error) {
    console.log(error);
    res.json({success:false,message:error.message})
  }
}


