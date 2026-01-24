import express from 'express';
import { authUser } from '../middlewares/authMiddleware.js';
import { addToCart, getUserCart, updateCart } from '../controllers/Cartcontroller.js';


const cartRouter = express.Router();

cartRouter.post("/add",authUser,addToCart);
cartRouter.post("/update",authUser,updateCart);
cartRouter.get("/get",authUser,getUserCart);

export default cartRouter;