import express from 'express';
import { authUser, vendorAuth } from '../middlewares/authMiddleware.js';
import { allOrders, approveReturn, cancelOrder, generateInvoice, placeOrder, placeOrderRazorpay, placeOrderStripe, requestReturn, updateStatus, userOrders, verifyRazorpay, verifyStripe } from '../controllers/orderController.js';



const orderRouter = express.Router();

orderRouter.post("/cod",authUser,placeOrder);
orderRouter.post("/stripe",authUser,placeOrderStripe);
orderRouter.post("/verify-stripe",authUser,verifyStripe);
orderRouter.post("/razorpay",authUser,placeOrderRazorpay);
orderRouter.post("/verify-razorpay",authUser,verifyRazorpay);
orderRouter.get("/my-orders",authUser,userOrders);
orderRouter.post("/cancel",authUser,cancelOrder);
orderRouter.get("/invoice/:orderId",authUser,generateInvoice);
orderRouter.post("/return",authUser,requestReturn);

orderRouter.get("/all",vendorAuth,allOrders);
orderRouter.post("/status",vendorAuth,updateStatus);
orderRouter.post("/approve",vendorAuth,approveReturn);

export default orderRouter;
