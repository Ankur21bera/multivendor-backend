import express from 'express';
import multer from 'multer';
import upload from '../middlewares/multer.js';
import { forgotvendorPassword, loginVendor, registerVendor, resetVendorPassword, updateVendorProfile, vendorDashboard, viewVendorProfile } from '../controllers/Vendorcontroller.js';
import { vendorAuth } from '../middlewares/authMiddleware.js';


const vendorRouter = express.Router();

vendorRouter.post("/vendor-register",upload.single("logo"),registerVendor);
vendorRouter.post("/vendor-login",loginVendor);
vendorRouter.get("/vendor-profile",vendorAuth,viewVendorProfile);
vendorRouter.put('/vendor-update',vendorAuth,upload.single("logo"),updateVendorProfile);
vendorRouter.post("/vendor-forgot",forgotvendorPassword);
vendorRouter.post("/vendor-reset",resetVendorPassword)
vendorRouter.get("/dashboard",vendorAuth,vendorDashboard)

export default vendorRouter;