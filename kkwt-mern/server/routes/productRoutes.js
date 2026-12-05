import express from "express";
import Product from "../models/Product.js";

const router = express.Router();

// CREATE a new product
router.post("/", async (req, res) => {
  try {
    const { name, description, price, stock, category, imageUrl } = req.body;
    const product = await Product.create({
      name,
      description,
      price: Number(price),
      stock: Number(stock ?? 10),
      category,
      imageUrl,
    });
    res.status(201).json(product);
  } catch (error) {
    res.status(400).json({ message: "Failed to create product", error: error.message });
  }
});

// READ all products (with optional search query)
router.get("/", async (req, res) => {
  try {
    const { search } = req.query;
    const query = search
      ? {
          $or: [
            { name: { $regex: search, $options: "i" } },
            { description: { $regex: search, $options: "i" } },
          ],
        }
      : {};
    const products = await Product.find(query).sort({ createdAt: 1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch products", error: error.message });
  }
});

// UPDATE a product & its stock
router.put("/:id", async (req, res) => {
  try {
    const { name, description, price, stock, category, imageUrl } = req.body;
    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(price !== undefined && { price: Number(price) }),
        ...(stock !== undefined && { stock: Number(stock) }),
        ...(category !== undefined && { category }),
        ...(imageUrl !== undefined && { imageUrl }),
      },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ message: "Product not found" });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: "Failed to update product", error: error.message });
  }
});

// DELETE a product
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Product not found" });
    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete product", error: error.message });
  }
});

export default router;