import express from 'express';
import { vendorAuth } from '../middlewares/authMiddleware.js';
import upload from '../middlewares/multer.js';
import { addProduct, publicListProducts, publicSingleProduct, removeProduct, singleProduct, updateProduct, vendorListProducts } from '../controllers/Productcontroller.js';



const productRouter = express.Router();

productRouter.post("/add-product",vendorAuth,upload.fields([{name:"image1"},{name:"image2"},{name:"image3"},{name:"image4"}]),addProduct);
productRouter.get("/product-list",vendorAuth,vendorListProducts);
productRouter.get("/single-product/:id",vendorAuth,singleProduct);
productRouter.put("/update-product/:id",vendorAuth,upload.fields([{name:"image1"},{name:"image2"},{name:"image3"},{name:"image4"}]),updateProduct);
productRouter.delete("/delete-product/:id",vendorAuth,removeProduct);
productRouter.get("/public-product",publicListProducts);
productRouter.get("/public-single/:id",publicSingleProduct);

export default productRouter;