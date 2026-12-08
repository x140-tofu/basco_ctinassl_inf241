import { useEffect, useState } from "react";
import { NavLink, Link } from "react-router-dom";
import axios from "axios";
import ConfirmModal from "../components/ConfirmationModal";
import UserNavBadge from "../components/UserNavBadge";

const API_URL = "http://localhost:5000/api/products";
const ORDERS_URL = "http://localhost:5000/api/orders";

export default function AdminShop({ user }) {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [lowStockThreshold, setLowStockThreshold] = useState(3);

  const [showModal, setShowModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showOrdersModal, setShowOrdersModal] = useState(false);

  const [historyLogs, setHistoryLogs] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    stock: 10,
    imageUrl: "",
  });

  // Custom KKWT confirmation modal & toast notification state
  const [confirmDialog, setConfirmDialog] = useState({
    open: false,
    type: "delete",
    message: "",
    confirmText: "Delete",
    onConfirm: null,
  });
  const [toast, setToast] = useState(null);

  const showToast = (text, type = "success") => {
    setToast({ text, type });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const adminName = user?.displayName || user?.username || "Admin";

  const fetchProducts = async (query = "") => {
    try {
      const res = await axios.get(`${API_URL}?search=${encodeURIComponent(query)}`);
      setProducts(res.data);
    } catch (err) {
      console.error("Error fetching products:", err);
    }
  };

  const fetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await axios.get(`${API_URL}/history`);
      setHistoryLogs(res.data);
    } catch (err) {
      console.error("Error fetching edit history:", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const fetchOrders = async () => {
    setLoadingOrders(true);
    try {
      const res = await axios.get(ORDERS_URL);
      setOrders(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching customer orders:", err);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    fetchProducts(search);
  }, [search]);

  useEffect(() => {
    fetchOrders();
  }, []);

  const lowStockProducts = products.filter(
    (p) => (p.stock ?? 0) <= Number(lowStockThreshold)
  );

  const handleOpenHistory = () => {
    setShowHistoryModal(true);
    fetchHistory();
  };

  const handleOpenOrders = () => {
    setShowOrdersModal(true);
    fetchOrders();
  };

  const promptDeleteOrder = (orderId) => {
    setConfirmDialog({
      open: true,
      type: "delete",
      message: "Remove this customer order record?",
      confirmText: "Delete",
      onConfirm: async () => {
        try {
          await axios.delete(`${ORDERS_URL}/${orderId}`);
          setOrders((prev) => prev.filter((o) => o._id !== orderId));
          showToast("Customer order removed.", "success");
        } catch (err) {
          showToast("Failed to delete order.", "error");
        } finally {
          setConfirmDialog((prev) => ({ ...prev, open: false }));
        }
      },
    });
  };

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
      adminName,
    };

    try {
      if (editingId) {
        await axios.put(`${API_URL}/${editingId}`, payload);
        showToast(`Updated "${form.name}"!`, "success");
      } else {
        await axios.post(API_URL, payload);
        showToast(`Added "${form.name}" to inventory!`, "success");
      }
      setShowModal(false);
      fetchProducts(search);
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to save product.",
        "error"
      );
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
        adminName,
      });
      fetchProducts(search);
      showToast(`${product.name} stock updated to ${nextStock}.`, "success");
    } catch (err) {
      showToast("Failed to update stock.", "error");
    }
  };

  const promptDeleteProduct = (product) => {
    setConfirmDialog({
      open: true,
      type: "delete",
      message: `Delete "${product.name}" from inventory?`,
      confirmText: "Delete",
      onConfirm: async () => {
        try {
          await axios.delete(
            `${API_URL}/${product._id}?adminName=${encodeURIComponent(adminName)}`
          );
          fetchProducts(search);
          showToast(`Deleted "${product.name}".`, "success");
        } catch (err) {
          showToast("Failed to delete product.", "error");
        } finally {
          setConfirmDialog((prev) => ({ ...prev, open: false }));
        }
      },
    });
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

          <UserNavBadge user={user} variant="plum" />
        </nav>
      </header>

      {/* MAIN CONTENT */}
      <main className="shop-container">
        <div className="shop-header-row admin-header-row">
          <h1 className="shop-title admin-shop-title">
            Manage Crochet Products &amp; Stocks
          </h1>

          <div className="shop-header-actions admin-header-actions">
            <button className="crud-add-btn orders-nav-btn" onClick={handleOpenOrders}>
              <span>Orders</span>
              {orders.length > 0 && (
                <span className="orders-count-pill">{orders.length}</span>
              )}
            </button>
            <button className="crud-add-btn" onClick={handleOpenHistory}>
              History
            </button>
            <button className="crud-add-btn" onClick={openCreateModal}>
              + Add Product
            </button>
          </div>
        </div>

        {/* LOW-STOCK ALERT BANNER */}
        <div className={`low-stock-banner ${lowStockProducts.length > 0 ? "has-alerts" : ""}`}>
          <div className="low-stock-banner-left">
            {lowStockProducts.length > 0 ? (
              <>
                <span className="low-stock-icon">⚠️</span>
                <div>
                  <strong>Low Stock Alert ({lowStockProducts.length}): </strong>
                  <span>
                    {lowStockProducts
                      .map((p) => `${p.name} (${p.stock ?? 0} left)`)
                      .join(", ")}
                  </span>
                </div>
              </>
            ) : (
              <span>✅ All crochet products are above the low-stock threshold.</span>
            )}
          </div>

          <label className="threshold-control">
            <span>Alert Threshold:</span>
            <input
              type="number"
              min="0"
              max="99"
              value={lowStockThreshold}
              onChange={(e) => setLowStockThreshold(Math.max(0, Number(e.target.value)))}
            />
          </label>
        </div>

        {/* 3-COLUMN ADMIN CARDS GRID */}
        <div className="patterns-grid">
          {products.map((item) => {
            const stockCount = item.stock ?? 0;
            const isOutOfStock = stockCount <= 0;
            const isLowStock = !isOutOfStock && stockCount <= Number(lowStockThreshold);

            return (
              <div
                className={`pattern-card ${isLowStock || isOutOfStock ? "card-low-stock-border" : ""}`}
                key={item._id}
              >
                <div>
                  <div className="pattern-img-frame">
                    <img src={item.imageUrl} alt={item.name} />
                  </div>

                  <div className="product-title-stock-row">
                    <h3>{item.name}</h3>
                    <span className={`stock-badge ${isOutOfStock ? "out" : isLowStock ? "low" : ""}`}>
                      {isOutOfStock
                        ? "Out of Stock"
                        : isLowStock
                        ? `Low Stock: ${stockCount}`
                        : `Stock: ${stockCount}`}
                    </span>
                  </div>

                  <p className="pattern-desc">{item.description}</p>
                </div>

                <div>
                  <div className="pattern-footer">
                    <span className="pattern-price">₱{item.price}</span>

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

                  <div className="crud-bar">
                    <button className="crud-btn" onClick={() => openEditModal(item)}>
                      Edit Details
                    </button>
                    <button
                      className="crud-btn delete"
                      onClick={() => promptDeleteProduct(item)}
                    >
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

      {/* CUSTOMER ORDERS MODAL */}
      {showOrdersModal && (
        <div className="modal-backdrop">
          <div className="modal-card history-modal-card">
            <div className="profile-card-header">
              <h2>Customer Orders ({orders.length})</h2>
              <button
                type="button"
                className="crud-btn"
                onClick={() => setShowOrdersModal(false)}
              >
                Close
              </button>
            </div>

            <div className="history-logs-list">
              {loadingOrders ? (
                <p className="purchases-empty">Loading customer orders...</p>
              ) : orders.length === 0 ? (
                <p className="purchases-empty">No customer orders placed yet.</p>
              ) : (
                orders.map((order) => (
                  <div key={order._id} className="purchase-order-card">
                    <div className="purchase-order-top">
                      <div>
                        <span className="purchase-order-id">
                          Order #{order._id.slice(-6).toUpperCase()}
                        </span>
                        <span className="purchase-order-date">
                          Customer: <strong>{order.customerName || "Guest"}</strong>
                          {order.email ? ` (${order.email})` : ""} •{" "}
                          {order.createdAt
                            ? new Date(order.createdAt).toLocaleString("en-PH", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "Confirmed"}
                        </span>
                      </div>

                      <button
                        type="button"
                        className="purchase-delete-btn"
                        onClick={() => promptDeleteOrder(order._id)}
                      >
                        Delete
                      </button>
                    </div>

                    <div className="purchase-payment-row">
                      <span>Payment Method:</span>
                      <strong>{order.paymentMethod || "Standard"}</strong>
                    </div>

                    <div className="purchase-items-list">
                      {(order.items || []).map((item, idx) => (
                        <div key={idx} className="purchase-item-row">
                          <div className="purchase-item-info">
                            {item.imageUrl && (
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="purchase-item-thumb"
                              />
                            )}
                            <span>{item.name}</span>
                          </div>
                          <span>₱{item.price}</span>
                        </div>
                      ))}
                    </div>

                    <div className="purchase-order-footer">
                      <span>Total Paid:</span>
                      <strong>
                        ₱
                        {order.totalAmount ??
                          (order.items || []).reduce((sum, i) => sum + Number(i.price || 0), 0)}
                      </strong>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADMIN EDIT HISTORY MODAL */}
      {showHistoryModal && (
        <div className="modal-backdrop">
          <div className="modal-card history-modal-card">
            <div className="profile-card-header">
              <h2>Inventory Edit History</h2>
              <button
                type="button"
                className="crud-btn"
                onClick={() => setShowHistoryModal(false)}
              >
                Close
              </button>
            </div>

            <div className="history-logs-list">
              {loadingHistory ? (
                <p className="purchases-empty">Loading edit history...</p>
              ) : historyLogs.length === 0 ? (
                <p className="purchases-empty">
                  No product edits recorded yet. Try adding, editing, or restocking a product!
                </p>
              ) : (
                historyLogs.map((log) => (
                  <div key={log._id} className="history-log-row">
                    <div className="history-log-top">
                      <span className={`history-action-badge ${log.action.toLowerCase()}`}>
                        {log.action}
                      </span>
                      <strong>{log.productName}</strong>
                      <span className="history-log-date">
                        {new Date(log.createdAt).toLocaleString("en-PH", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="history-log-details">{log.details}</p>
                    <span className="history-log-admin">By: {log.adminName}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* KKWT CENTERED CONFIRMATION MODAL */}
      <ConfirmModal
        open={confirmDialog.open}
        type={confirmDialog.type}
        message={confirmDialog.message}
        confirmText={confirmDialog.confirmText}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, open: false }))}
      />

      {/* FLOATING TOAST NOTIFICATION */}
      {toast && (
        <div className={`kkwt-toast ${toast.type === "error" ? "error" : ""}`}>
          <span className="kkwt-toast-badge">
            {toast.type === "error" ? "!" : "✓"}
          </span>
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}