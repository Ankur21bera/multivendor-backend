import Stripe from "stripe";
import razorpay from "razorpay";
import orderModel from "../models/orderModel.js";
import PDFDocument from "pdfkit";
import productModel from "../models/productModel.js";
import crypto from "crypto";
import mongoose from "mongoose";
import userModel from "../models/userModel.js";

const currency = "usd";
const deliveryCharge = 10;

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const razorpayInstance = new razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

export const placeOrder = async (req, res) => {
  try {
    const { items, amount, address } = req.body;
    const userId = req.userId;
    const newOrder = await orderModel.create({
      userId,
      items,
      amount,
      address,
      paymentMethod: "COD",
      payment: false,
      date: Date.now(),
    });
    await userModel.findByIdAndUpdate(userId, { cartData: {} });
    res.json({
      success: true,
      message: "Order Placed Successfully",
      orderId: newOrder._id,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export const placeOrderStripe = async (req, res) => {
  try {
    const { items, address } = req.body;
    const userId = req.userId;
    const { origin } = req.headers;

    if (!items || items.length === 0) {
      return res.json({ success: false, message: "Cart is empty" });
    }

    let totalAmount = 0;
    const line_items = [];

    for (const item of items) {
      const product = await productModel.findById(item.productId);
      if (!product) continue;

      const base = product.basePrice;
      const discount = (base * product.discountPercentage) / 100;
      const afterDiscount = base - discount;
      const gst = (afterDiscount * product.gstPercentage) / 100;
      const shipping = product.shippingFee || 0;

      const finalPrice = afterDiscount + gst + shipping;

      totalAmount += finalPrice * item.quantity;

      line_items.push({
        price_data: {
          currency: "usd",
          product_data: { name: product.name },
          unit_amount: Math.round(finalPrice * 100),
        },
        quantity: item.quantity,
      });
    }

    const newOrder = await orderModel.create({
      userId,
      items,
      amount: totalAmount,
      address,
      paymentMethod: "Stripe",
      payment: false,
      status: "Order Placed",
      date: Date.now(),
    });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items,
      mode: "payment",
      success_url: `${origin}/verify-stripe?success=true&orderId=${newOrder._id}`,
      cancel_url: `${origin}/verify-stripe?success=false&orderId=${newOrder._id}`,
    });

    res.json({ success: true, session_url: session.url });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export const verifyStripe = async (req, res) => {
  try {
    const { success, orderId } = req.body;

    if (!orderId) {
      return res.json({ success: false, message: "Order ID missing" });
    }

    if (success === "true") {
      await orderModel.findByIdAndUpdate(orderId, {
        payment: true,
        status: "Order Placed",
      });

      return res.json({ success: true });
    } else {
      await orderModel.findByIdAndDelete(orderId);
      return res.json({ success: false });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};


export const verifyRazorpay = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId,
    } = req.body;

    const userId = req.userId;

    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.json({ success: false, message: "Invalid Signature" });
    }

    await orderModel.findByIdAndUpdate(orderId, {
      payment: true,
      paymentId: razorpay_payment_id,
      status: "Order Placed",
    });

    await userModel.findByIdAndUpdate(userId, { cartData: {} });

    res.json({ success: true, message: "Order Placed Successfully" });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

export const placeOrderRazorpay = async (req, res) => {
  try {
    const { items, amount, address } = req.body;
    const userId = req.userId;

    if (!items || items.length === 0) {
      return res.json({ success: false, message: "Cart is empty" });
    }

    if (!amount || amount <= 0) {
      return res.json({ success: false, message: "Invalid amount" });
    }

    const newOrder = await orderModel.create({
      userId,
      items,
      amount,
      address,
      paymentMethod: "Razorpay",
      payment: false,
      date: Date.now(),
    });

    const options = {
      amount: Math.round(amount * 100), 
      currency: "INR",
      receipt: newOrder._id.toString(),
    };

    razorpayInstance.orders.create(options, (err, order) => {
      if (err || !order) {
        console.log("Razorpay Error:", err);
        return res.status(500).json({
          success: false,
          message: "Failed to create Razorpay order",
        });
      }

      res.json({
        success: true,
        order,
        mongoOrderId: newOrder._id,
      });
    });

  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Razorpay order failed",
    });
  }
};


export const userOrders = async (req, res) => {
  try {
    const userObjectId = new mongoose.Types.ObjectId(req.userId);

    const orders = await orderModel
      .find({ userId: userObjectId })
      .populate("items.productId");

    res.json({ success: true, orders });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};




export const allOrders = async (req, res) => {
  try {
    const orders = await orderModel
      .find({})
      .populate("items.productId");

    res.json({ success: true, orders });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};


export const updateStatus = async (req, res) => {
  const { orderId, status } = req.body;

  const updateData = { status };
  if (status === "Delivered") updateData.payment = true;

  await orderModel.findByIdAndUpdate(orderId, updateData);
  res.json({ success: true, message: "Status Updated" });
};

export const cancelOrder = async (req, res) => {
  try {
    const userId = req.userId;
    const { orderId } = req.body;

    const order = await orderModel.findById(orderId);
    if (!order) {
      return res.json({ success: false, message: "Order Not Found" });
    }

    if (order.userId.toString() !== userId.toString()) {
      return res.json({ success: false, message: "Unauthorised" });
    }

    if (["Shipped", "Delivered"].includes(order.status)) {
      return res.json({
        success: false,
        message: "Order cannot be cancelled, please return instead",
      });
    }

    order.status = "Cancelled";
    await order.save();

    res.json({ success: true, message: "Order Cancelled Successfully" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export const generateInvoice = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await orderModel
      .findById(orderId)
      .populate("items.productId");

    if (!order) return res.status(404).json({ message: "Order not found" });

    if (order.userId.toString() !== req.userId)
      return res.status(401).json({ message: "Unauthorized" });

    const doc = new PDFDocument({ margin: 40 });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=invoice-${orderId}.pdf`
    );

    doc.pipe(res);

    doc.fontSize(20).text("INVOICE", { align: "center" });
    doc.moveDown();

    doc.fontSize(12);
    doc.text(`Order ID: ${order._id}`);
    doc.text(`Date: ${new Date(order.date).toDateString()}`);
    doc.text(`Payment Method: ${order.paymentMethod}`);
    doc.text(`Status: ${order.status}`);
    doc.moveDown();

    doc.text("Billing Address:");
    doc.text(`${order.address.firstName} ${order.address.lastName}`);
    doc.text(`${order.address.address} ${order.address.state}`);
    doc.text(`${order.address.city}, ${order.address.zipcode}`);
    doc.moveDown();

    doc.text("Items:");
    doc.moveDown();

    order.items.forEach((item, index) => {
      const product = item.productId;
      doc.text(
        `${index + 1}. ${product.name} | Qty: ${item.quantity} | Rs. ${
          product.finalPrice
        }`
      );
    });

    doc.moveDown();
    doc
      .fontSize(14)
      .text(`Total Amount: Rs. ${order.amount}`, { align: "right" });

    doc.end();
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

export const requestReturn = async (req, res) => {
  try {
    const userId = req.userId;
    const { orderId, reason } = req.body;

    const order = await orderModel.findById(orderId);
    if (!order) {
      return res.json({ success: false, message: "Order Is Not Found" });
    }

    if (order.userId.toString() !== userId) {
      return res.json({ success: false, message: "Unauthorised" });
    }

    if (order.status !== "Delivered") {
      return res.json({
        success: false,
        message: "Only Delivered Order Can Be Return",
      });
    }

    const deliveredDate = new Date(order.date);
    const diffDays =
      (Date.now() - deliveredDate.getTime()) / (1000 * 60 * 60 * 24);

    if (diffDays > 7) {
      return res.json({
        success: false,
        message: "Sorry Your Delivery Return Time Is Over",
      });
    }

    order.status = "Return Requested";
    order.returnReason = reason;
    order.returnRequestedAt = new Date();

    await order.save();

    res.json({
      success: true,
      message: "Return Request Submit Successfully",
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};



// export const approveReturn = async (req, res) => {
//   try {
//     const { orderId } = req.body;

//     if (!orderId) {
//       return res.json({ success: false, message: "OrderId is required" });
//     }

//     const order = await orderModel.findById(orderId);

//     if (!order) {
//       return res.json({ success: false, message: "Order not found" });
//     }

  
//     if (order.status === "Returned") {
//       return res.json({
//         success: false,
//         message: "Order already returned",
//       });
//     }

//     if (order.status !== "Return Requested") {
//       return res.json({
//         success: false,
//         message: `Return not allowed in status: ${order.status}`,
//       });
//     }

    
//     if (order.payment && order.paymentMethod === "Stripe") {
//       if (!order.paymentId) {
//         return res.json({
//           success: false,
//           message: "Stripe paymentId missing",
//         });
//       }

//       await stripe.refunds.create({
//         payment_intent: order.paymentId,
//       });

//       order.refund = true;
//     }

    
//     if (order.payment && order.paymentMethod === "Razorpay") {
//       if (!order.paymentId) {
//         return res.json({
//           success: false,
//           message: "Razorpay paymentId missing",
//         });
//       }

//       await razorpayInstance.payments.refund(order.paymentId);
//       order.refund = true;
//     }

    
//     if (order.paymentMethod === "COD") {
//       order.refund = true;
//     }

//     order.status = "Returned";
//     order.returnedAt = new Date();

//     await order.save();

//     return res.json({
//       success: true,
//       message: "Return approved successfully",
//     });
//   } catch (error) {
//     console.log("APPROVE RETURN ERROR:", error);
//     res.json({ success: false, message: error.message });
//   }
// };


export const approveReturn = async (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return res.json({ success: false, message: "OrderId is required" });
    }

    const order = await orderModel.findById(orderId);

    if (!order) {
      return res.json({ success: false, message: "Order not found" });
    }

    if (order.status === "Returned") {
      return res.json({
        success: false,
        message: "Order already returned",
      });
    }

    if (order.status !== "Return Requested") {
      return res.json({
        success: false,
        message: `Return not allowed in status: ${order.status}`,
      });
    }

    
    if (order.paymentMethod === "Stripe") {
      order.refund = true; 
    }

   
    if (order.paymentMethod === "Razorpay" && order.paymentId) {
      await razorpayInstance.payments.refund(order.paymentId);
      order.refund = true;
    }

   
    if (order.paymentMethod === "COD") {
      order.refund = true;
    }

    order.status = "Returned";
    order.returnedAt = new Date();

    await order.save();

    return res.json({
      success: true,
      message: "Return approved successfully",
    });
  } catch (error) {
    console.log("APPROVE RETURN ERROR:", error);
    res.json({ success: false, message: error.message });
  }
};


