import { useEffect, useState } from "react";
import { NavLink, Link } from "react-router-dom";
import axios from "axios";

const API_URL = "http://localhost:5000/api/products";

export default function AdminShop({ user }) {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    stock: 10,
    imageUrl: "",
  });

  const fetchProducts = async (query = "") => {
    try {
      const res = await axios.get(`${API_URL}?search=${encodeURIComponent(query)}`);
      setProducts(res.data);
    } catch (err) {
      console.error("Error fetching products:", err);
    }
  };

  useEffect(() => {
    fetchProducts(search);
  }, [search]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      name: "",
      description: "",
      price: "",
      stock: 10,
      imageUrl: "/images/shop_beanie.png",
    });
    setShowModal(true);
  };

  const openEditModal = (product) => {
    setEditingId(product._id);
    setForm({
      name: product.name,
      description: product.description,
      price: product.price,
      stock: product.stock ?? 0,
      imageUrl: product.imageUrl,
    });
    setShowModal(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      price: Number(form.price),
      stock: Number(form.stock),
    };

    try {
      if (editingId) {
        await axios.put(`${API_URL}/${editingId}`, payload);
      } else {
        await axios.post(API_URL, payload);
      }
      setShowModal(false);
      fetchProducts(search);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save product.");
    }
  };

  const handleQuickStockChange = async (product, delta) => {
    const nextStock = Math.max(0, (product.stock ?? 0) + delta);
    try {
      await axios.put(`${API_URL}/${product._id}`, {
        name: product.name,
        description: product.description,
        price: product.price,
        stock: nextStock,
        imageUrl: product.imageUrl,
      });
      fetchProducts(search);
    } catch (err) {
      alert("Failed to update stock.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this crochet product from inventory?")) return;
    try {
      await axios.delete(`${API_URL}/${id}`);
      fetchProducts(search);
    } catch (err) {
      alert("Failed to delete product.");
    }
  };

  return (
    <div className="shop-page-wrapper">
      {/* TOP BAR */}
      <header className="shop-navbar">
        <div className="shop-nav-left">
          <Link to="/" className="brand-logo">
            <img src="/images/logo.png" alt="KKWT Logo" className="logo-img" />
            <span>KKWT</span>
          </Link>

          <div className="search-box">
            <input
              type="text"
              placeholder="Search inventory..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9e858d" strokeWidth="2.3">
              <circle cx="11" cy="11" r="7" />
              <line x1="16.5" y1="16.5" x2="21" y2="21" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <nav className="nav-links">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/shop">Customer Shop</NavLink>
          <NavLink to="/shop/admin">Admin</NavLink>

          {user ? (
            <Link to="/profile" className="pill-btn btn-plum">
              {user.displayName || user.username}
            </Link>
          ) : (
            <Link to="/login" className="pill-btn btn-plum">
              Login
            </Link>
          )}
        </nav>
      </header>

      {/* MAIN CONTENT */}
      <main className="shop-container">
        <div className="shop-header-row">
          <h1 className="shop-title">Manage Crochet Products &amp; Stocks</h1>

          <div className="shop-header-actions">
            <button className="crud-add-btn" onClick={openCreateModal}>
              + Add Product
            </button>
          </div>
        </div>

        {/* 3-COLUMN ADMIN CARDS GRID */}
        <div className="patterns-grid">
          {products.map((item) => {
            const stockCount = item.stock ?? 0;
            const isOutOfStock = stockCount <= 0;

            return (
              <div className="pattern-card" key={item._id}>
                <div>
                  <div className="pattern-img-frame">
                    <img src={item.imageUrl} alt={item.name} />
                  </div>

                  <div className="product-title-stock-row">
                    <h3>{item.name}</h3>
                    <span className={`stock-badge ${isOutOfStock ? "out" : stockCount <= 3 ? "low" : ""}`}>
                      {isOutOfStock ? "Out of Stock" : `Stock: ${stockCount}`}
                    </span>
                  </div>

                  <p className="pattern-desc">{item.description}</p>
                </div>

                <div>
                  <div className="pattern-footer">
                    <span className="pattern-price">₱{item.price}</span>

                    {/* QUICK STOCK CONTROLS */}
                    <div className="card-actions">
                      <button
                        type="button"
                        className="crud-btn"
                        title="Decrease stock by 1"
                        disabled={isOutOfStock}
                        onClick={() => handleQuickStockChange(item, -1)}
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        className="crud-btn"
                        title="Restock by 1"
                        onClick={() => handleQuickStockChange(item, 1)}
                      >
                        +1
                      </button>
                    </div>
                  </div>

                  {/* EDIT / DELETE CONTROLS */}
                  <div className="crud-bar">
                    <button className="crud-btn" onClick={() => openEditModal(item)}>
                      Edit Details
                    </button>
                    <button className="crud-btn delete" onClick={() => handleDelete(item._id)}>
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* CREATE / EDIT PRODUCT MODAL */}
      {showModal && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h2 style={{ marginBottom: "1rem" }}>
              {editingId ? "Edit Crochet Product" : "Add Crochet Product"}
            </h2>
            <form onSubmit={handleSaveProduct}>
              <div className="form-group">
                <label>Product Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Handmade Crochet Beanie"
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  required
                  rows="3"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the crochet product..."
                />
              </div>
              <div className="form-row-2col">
                <div className="form-group">
                  <label>Price (₱)</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="300"
                  />
                </div>
                <div className="form-group">
                  <label>Stock Quantity</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    placeholder="10"
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Image Path or URL</label>
                <input
                  required
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="/images/shop_beanie.png"
                />
              </div>
              <div style={{ display: "flex", gap: "0.8rem", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="crud-btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="pill-btn btn-plum">
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}