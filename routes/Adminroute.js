import express from 'express';
import { authAdmin } from '../middlewares/authMiddleware.js';
import { adminDashboardStats, approveRejectVendor, calculateOrderCommission, getAdminCommissionReport, getAllOrdersAdmin, getAllVendors, getSingleOrderAdmin, getVendorDetails, getVendorEarnings, getVendorSalesAndOrders, settleVendorPayment, toggleVendorStatus } from '../controllers/adminController.js';


const adminRouter = express.Router();

adminRouter.get("/admin-dashboard",authAdmin,adminDashboardStats);
adminRouter.get("/vendors",authAdmin,getAllVendors);
adminRouter.get("/vendor/:vendorId",authAdmin,getVendorDetails);
adminRouter.put("/vendor/verify/:vendorId",authAdmin,approveRejectVendor);
adminRouter.put("/vendor/toggle-status/:vendorId",authAdmin,toggleVendorStatus);
adminRouter.get("/vendor-sales/:vendorId",authAdmin,getVendorSalesAndOrders);
adminRouter.get("/orders",authAdmin,getAllOrdersAdmin);
adminRouter.get("/order/:orderId",authAdmin,getSingleOrderAdmin)
adminRouter.get("/commission/order/:orderId",authAdmin,calculateOrderCommission);
adminRouter.get("/commission/report",authAdmin,getAdminCommissionReport);
adminRouter.get("/commission/vendor/:vendorId",authAdmin,getVendorEarnings);
adminRouter.post("/commission/settle",authAdmin,settleVendorPayment);


export default adminRouter;