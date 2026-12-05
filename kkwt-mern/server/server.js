import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import Product from "./models/Product.js";
import Order from "./models/Order.js";
import Cart from "./models/Cart.js";
import User from "./models/User.js";

dotenv.config();
const app = express();

app.use(cors());
app.use(express.json({ limit: "5mb" }));

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);

// Save a checked-out cart & deduct product stock
app.post("/api/orders", async (req, res) => {
  try {
    const { userId, customerName, email, items, totalAmount, paymentMethod } = req.body;

    // Tally quantity per productId in the cart
    const qtyMap = {};
    for (const item of items || []) {
      const pid = item.productId || item.patternId || item._id;
      if (pid) {
        qtyMap[pid] = (qtyMap[pid] || 0) + (item.quantity || 1);
      }
    }

    // Verify enough stock exists before creating order
    for (const [pid, qty] of Object.entries(qtyMap)) {
      const product = await Product.findById(pid);
      if (product && product.stock < qty) {
        return res.status(400).json({
          message: `Insufficient stock for "${product.name}". Only ${product.stock} left.`,
        });
      }
    }

    // Deduct purchased quantities from MongoDB stock
    for (const [pid, qty] of Object.entries(qtyMap)) {
      await Product.findByIdAndUpdate(pid, { $inc: { stock: -qty } });
    }

    const newOrder = await Order.create({
      userId,
      customerName,
      email,
      items,
      totalAmount,
      paymentMethod,
    });

    res.status(201).json(newOrder);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// View all saved orders
app.get("/api/orders", async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update an existing order by ID (e.g., payment method or updated items/total)
app.put("/api/orders/:id", async (req, res) => {
  try {
    const { items, paymentMethod, customerName } = req.body;

    const updatedFields = {};
    if (paymentMethod !== undefined) updatedFields.paymentMethod = paymentMethod;
    if (customerName !== undefined) updatedFields.customerName = customerName;
    if (Array.isArray(items)) {
      updatedFields.items = items;
      updatedFields.totalAmount = items.reduce(
        (sum, item) => sum + Number(item.price || 0),
        0
      );
    }

    const updatedOrder = await Order.findByIdAndUpdate(
      req.params.id,
      updatedFields,
      { new: true }
    );

    if (!updatedOrder) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json(updatedOrder);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete an order by ID
app.delete("/api/orders/:id", async (req, res) => {
  try {
    const deleted = await Order.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Order not found" });
    res.json({ message: "Order deleted successfully", deleted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get logged-in user's cart
app.get("/api/users/:id/cart", async (req, res) => {
  try {
    const userCart = await Cart.findOne({ userId: req.params.id });
    res.json(userCart ? userCart.items : []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Save/update logged-in user's cart
app.put("/api/users/:id/cart", async (req, res) => {
  try {
    const updatedCart = await Cart.findOneAndUpdate(
      { userId: req.params.id },
      {
        userId: req.params.id,
        items: req.body.cart || [],
      },
      { new: true, upsert: true }
    );
    res.json(updatedCart.items);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get user profile by ID
app.get("/api/users/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update user profile (Crocheter Information + Avatar)
app.put("/api/users/:id", async (req, res) => {
  try {
    const {
      displayName,
      username,
      age,
      email,
      address,
      mobileNumber,
      profileImage,
    } = req.body;

    // Prevent duplicate username or email from another account
    const duplicate = await User.findOne({
      _id: { $ne: req.params.id },
      $or: [{ username }, { email }],
    });
    if (duplicate) {
      return res.status(400).json({ message: "Username or email is already taken." });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      {
        displayName,
        username,
        age,
        email,
        address,
        mobileNumber,
        profileImage,
      },
      { new: true, runValidators: true }
    ).select("-password");

    if (!updatedUser) return res.status(404).json({ message: "User not found" });
    res.json(updatedUser);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

const seedDefaultProducts = async () => {
  const count = await Product.countDocuments();
  if (count === 0) {
    await Product.insertMany([
      {
        name: "Beanie",
        description: "a soft, close-fitting, brimless cap designed to sit snugly over the crown of the head.",
        price: 300,
        stock: 15,
        category: "beanie",
        imageUrl: "/images/shop_beanie.png",
      },
      {
        name: "Lavender",
        description: "a charming, handmade lavender bouquet crafted around a green-wrapped stem.",
        price: 350,
        stock: 10,
        category: "flowers",
        imageUrl: "/images/shop_flower.png",
      },
      {
        name: "Hair Clip",
        description: "handmade with soft cotton yarn, this charming crochet flower hair clip adds a sweet, vintage touch to any hairstyle.",
        price: 250,
        stock: 20,
        category: "accessories",
        imageUrl: "/images/shop_clip.png",
      },
    ]);
    console.log("Seeded default KKWT crochet products!");
  }
};

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("Connected to MongoDB");
    await seedDefaultProducts();
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  })
  .catch((err) => console.error("MongoDB connection error:", err));