import { v2 as cloudinary } from "cloudinary";
import productModel from "../models/productModel.js";

const calculateFinalPrice = (
  basePrice,
  discountPercentage,
  gstPercentage,
  shippingFee
) => {
  let priceAfterDiscount = basePrice - (basePrice * discountPercentage) / 100;
  let gstAmount = (priceAfterDiscount * gstPercentage) / 100;
  return Math.round(priceAfterDiscount + gstAmount + shippingFee);
};

export const addProduct = async (req, res) => {
  try {
    const vendorId = req.vendorId;
    const {
      name,
      description,
      basePrice,
      discountPercentage,
      gstPercentage,
      shippingFee,
      category,
      subCategory,
      sizes,
      bestseller,
    } = req.body;
    const images = [
      req.files?.image1?.[0],
      req.files?.image2?.[0],
      req.files?.image3?.[0],
      req.files?.image4?.[0],
    ].filter(Boolean);

    if (images.length === 0) {
      return res.json({ success: false, message: "Please Upload The Image" });
    }
    const imageUrls = await Promise.all(
      images.map(async (img) => {
        const upload = await cloudinary.uploader.upload(img.path, {
          folder: "products",
        });
        return upload.secure_url;
      })
    );

    let parsedSizes = [];
    if (sizes) {
      parsedSizes = Array.isArray(sizes) ? sizes : JSON.parse(sizes);
    }

    const finalPrice = calculateFinalPrice(
      Number(basePrice),
      Number(discountPercentage || 0),
      Number(gstPercentage || 0),
      Number(shippingFee || 0)
    );
    const product = await productModel.create({
      vendor: vendorId,
      name,
      description,
      basePrice: Number(basePrice),
      discountPercentage: Number(discountPercentage || 0),
      gstPercentage: Number(gstPercentage || 0),
      shippingFee: Number(shippingFee || 0),
      finalPrice,
      category,
      subCategory,
      sizes: JSON.parse(sizes),
      bestseller: bestseller === "true",
      image: imageUrls,
    });
    res.json({ success: true, message: "Product Add Successfully", product });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export const vendorListProducts = async (req, res) => {
  try {
    const products = await productModel.find({
      vendor: req.vendorId,
    });
    res.json({ success: true, products });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export const singleProduct = async (req, res) => {
  try {
    const product = await productModel.findOne({
      _id: req.params.id,
      vendor: req.vendorId,
    });
    if (!product) {
      return res.json({ success: false, message: "Product Is Not Found" });
    }
    res.json({ success: true, product });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};


export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await productModel.findOne({
      _id: id,
      vendor: req.vendorId,
    });

    if (!product) {
      return res.json({
        success: false,
        message: "Product Is Not Found",
      });
    }

    const {
      name,
      description,
      basePrice,
      discountPercentage,
      gstPercentage,
      shippingFee,
      category,
      subCategory,
      sizes,
      bestseller,
    } = req.body;

    /* ===================== IMAGES ===================== */
    const images = [
      req.files?.image1?.[0],
      req.files?.image2?.[0],
      req.files?.image3?.[0],
      req.files?.image4?.[0],
    ].filter(Boolean);

    if (images.length > 0) {
      const imageUrls = await Promise.all(
        images.map(async (img) => {
          const upload = await cloudinary.uploader.upload(img.path, {
            folder: "products",
          });
          return upload.secure_url;
        })
      );
      product.image = imageUrls;
    }

    /* ===================== SIZES ===================== */
    if (sizes) {
      if (Array.isArray(sizes)) {
        product.sizes = sizes;
      } else if (typeof sizes === "string") {
        if (sizes.includes(",")) {
          // "M,L,XXL"
          product.sizes = sizes.split(",").map((s) => s.trim());
        } else {
          // '["M","L"]' OR single value
          try {
            product.sizes = JSON.parse(sizes);
          } catch (err) {
            product.sizes = [sizes];
          }
        }
      }
    }

    /* ===================== BASIC FIELDS ===================== */
    if (name) product.name = name;
    if (description) product.description = description;
    if (basePrice !== undefined) product.basePrice = Number(basePrice);
    if (discountPercentage !== undefined)
      product.discountPercentage = Number(discountPercentage);
    if (gstPercentage !== undefined)
      product.gstPercentage = Number(gstPercentage);
    if (shippingFee !== undefined)
      product.shippingFee = Number(shippingFee);
    if (category) product.category = category;
    if (subCategory) product.subCategory = subCategory;
    if (bestseller !== undefined)
      product.bestseller = bestseller === "true";

    /* ===================== FINAL PRICE ===================== */
    product.finalPrice = calculateFinalPrice(
      product.basePrice,
      product.discountPercentage,
      product.gstPercentage,
      product.shippingFee
    );

    await product.save();

    res.json({
      success: true,
      message: "Product Updated Successfully",
      product,
    });
  } catch (error) {
    console.error(error);
    res.json({
      success: false,
      message: error.message,
    });
  }
};


export const removeProduct = async (req, res) => {
  try {
    const product = await productModel.findByIdAndDelete({
      _id: req.params.id,
      vendor: req.vendorId,
    });
    if (!product) {
      return res.json({ success: false, message: "Product Not Found" });
    }
    res.json({ success: true, message: "Product Deleted Successfully" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export const publicListProducts = async (req, res) => {
  const products = await productModel.find();
  res.json({ success: true, products });
};

export const publicSingleProduct = async (req, res) => {
  const product = await productModel.findById(req.params.id);
  if (!product)
    return res.json({ success: false, message: "Product not found" });

  res.json({ success: true, product });
};
