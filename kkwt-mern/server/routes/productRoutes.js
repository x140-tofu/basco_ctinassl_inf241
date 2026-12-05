import express from "express";
import Product from "../models/Product.js";
import EditHistory from "../models/EditHistory.js";

const router = express.Router();

// GET all admin edit history logs (newest first)
router.get("/history", async (req, res) => {
  try {
    const logs = await EditHistory.find().sort({ createdAt: -1 }).limit(50);
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch edit history", error: error.message });
  }
});

// CREATE a new product
router.post("/", async (req, res) => {
  try {
    const { name, description, price, stock, category, imageUrl, adminName } = req.body;
    const product = await Product.create({
      name,
      description,
      price: Number(price),
      stock: Number(stock ?? 10),
      category,
      imageUrl,
    });

    await EditHistory.create({
      adminName: adminName || "Admin",
      action: "CREATED",
      productName: product.name,
      details: `Added product at ₱${product.price} with ${product.stock} initial stock.`,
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
    const existing = await Product.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Product not found" });

    const { name, description, price, stock, category, imageUrl, adminName } = req.body;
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

    // Build human-readable summary of what changed
    const changes = [];
    if (existing.name !== updated.name) changes.push(`Name: "${existing.name}" → "${updated.name}"`);
    if (existing.price !== updated.price) changes.push(`Price: ₱${existing.price} → ₱${updated.price}`);
    if (existing.stock !== updated.stock) changes.push(`Stock: ${existing.stock} → ${updated.stock}`);
    if (existing.description !== updated.description) changes.push("Description updated");
    if (existing.imageUrl !== updated.imageUrl) changes.push("Image updated");

    if (changes.length > 0) {
      const isOnlyStock = changes.length === 1 && existing.stock !== updated.stock;
      await EditHistory.create({
        adminName: adminName || "Admin",
        action: isOnlyStock ? "RESTOCKED" : "UPDATED",
        productName: updated.name,
        details: changes.join(" | "),
      });
    }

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

    await EditHistory.create({
      adminName: req.query.adminName || "Admin",
      action: "DELETED",
      productName: deleted.name,
      details: `Removed product (was ₱${deleted.price}, ${deleted.stock} left in stock).`,
    });

    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete product", error: error.message });
  }
});

export default router;