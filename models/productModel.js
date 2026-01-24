import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true },
    name:{type:String,required:true,trim:true},
    description:{type:String,required:true},
    basePrice:{type:Number,required:true},
    discountPercentage:{type:Number,default:0,min:0,max:100},
    gstPercentage:{type:Number,default:0,min:0,max:100},
    shippingFee:{type:Number,default:0},
    image:{type:[String],required:true},
    category:{type:String,required:true},
    subCategory:{type:String,required:true},
    sizes: {type: [String],required: true},
    bestseller:{type:Boolean,default:false},
    finalPrice:{type:Number},
    createdAt:{type:Date,default:Date.now}
},{timestamps:true})

const productModel = mongoose.models.product || mongoose.model("product",productSchema);

export default productModel;