import { useState, useEffect, useRef } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import axios from "axios";
import ConfirmModal from "../components/ConfirmationModal";

export default function Profile({ user, setUser }) {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState("info"); // "info" | "purchases"
  const [form, setForm] = useState({
    displayName: "",
    username: "",
    age: "",
    email: "",
    address: "",
    mobileNumber: "",
    profileImage: "",
  });

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Order editing state
  const [editingOrderId, setEditingOrderId] = useState(null);
  const [editPaymentMethod, setEditPaymentMethod] = useState("");
  const [editItems, setEditItems] = useState([]);

  // Custom KKWT confirmation modal & toast state
  const [confirmDialog, setConfirmDialog] = useState({
    open: false,
    type: "logout",
    message: "",
    confirmText: "Confirm",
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

  const isAdmin =
    user?.role === "admin" || user?.username?.toLowerCase() === "admin";

  // Populate form from user prop & fetch latest profile from MongoDB
  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }

    const userId = user._id || user.id;
    setForm({
      displayName: user.displayName || "",
      username: user.username || "",
      age: user.age || "",
      email: user.email || "",
      address: user.address || "",
      mobileNumber: user.mobileNumber || "",
      profileImage: user.profileImage || "",
    });

    if (userId) {
      axios
        .get(`http://localhost:5000/api/users/${userId}`)
        .then((res) => {
          const fresh = res.data;
          setForm({
            displayName: fresh.displayName || "",
            username: fresh.username || "",
            age: fresh.age || "",
            email: fresh.email || "",
            address: fresh.address || "",
            mobileNumber: fresh.mobileNumber || "",
            profileImage: fresh.profileImage || "",
          });
        })
        .catch((err) => console.error("Error loading profile:", err));
    }
  }, [user, navigate]);

  // Fetch user's order history when switching to Purchases tab
  const fetchUserOrders = async () => {
    if (!user) return;
    setLoadingOrders(true);
    try {
      const res = await axios.get("http://localhost:5000/api/orders");
      const allOrders = Array.isArray(res.data) ? res.data : [];
      const userId = user._id || user.id;

      const userOrders = allOrders.filter(
        (order) =>
          (userId && order.userId === userId) ||
          (user.username && order.customerName === user.username) ||
          (user.email && order.email === user.email)
      );
      setOrders(userOrders);
    } catch (err) {
      console.error("Error fetching purchases:", err);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    if (activeTab === "purchases") {
      fetchUserOrders();
    }
  }, [activeTab]);

  const promptLogout = () => {
    setConfirmDialog({
      open: true,
      type: "logout",
      message: "Are you sure you want to logout?",
      confirmText: "Logout",
      onConfirm: () => {
        localStorage.removeItem("kkwt_user");
        localStorage.removeItem("kkwt_token");
        localStorage.removeItem("kkwt_cart");
        if (setUser) {
          setUser(null);
          navigate("/login");
        } else {
          window.location.href = "/login";
        }
      },
    });
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setForm((prev) => ({ ...prev, profileImage: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveAvatar = () => {
    setForm((prev) => ({ ...prev, profileImage: "" }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const userId = user?._id || user?.id;
    if (!userId) return;

    try {
      const res = await axios.put(`http://localhost:5000/api/users/${userId}`, {
        displayName: form.displayName,
        username: form.username,
        age: form.age,
        email: form.email,
        address: form.address,
        mobileNumber: form.mobileNumber,
        profileImage: form.profileImage,
      });

      const updatedUser = { ...user, ...res.data };
      localStorage.setItem("kkwt_user", JSON.stringify(updatedUser));
      if (setUser) setUser(updatedUser);
      showToast("Profile saved successfully!", "success");
    } catch (err) {
      showToast(
        err.response?.data?.message || "Failed to update profile.",
        "error"
      );
    }
  };

  // Order Edit & Delete handlers
  const startEditingOrder = (order) => {
    setEditingOrderId(order._id);
    setEditPaymentMethod(order.paymentMethod || "GCash");
    setEditItems([...(order.items || [])]);
  };

  const cancelEditingOrder = () => {
    setEditingOrderId(null);
    setEditPaymentMethod("");
    setEditItems([]);
  };

  const removeEditItem = (idxToRemove) => {
    setEditItems((prev) => prev.filter((_, idx) => idx !== idxToRemove));
  };

  const saveEditedOrder = async (orderId) => {
    if (editItems.length === 0) {
      showToast(
        "An order must have at least 1 item. Use Delete to cancel it.",
        "error"
      );
      return;
    }

    try {
      const res = await axios.put(`http://localhost:5000/api/orders/${orderId}`, {
        paymentMethod: editPaymentMethod,
        items: editItems,
      });

      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? res.data : o))
      );
      cancelEditingOrder();
      showToast("Order updated!", "success");
    } catch (err) {
      showToast("Failed to update order.", "error");
    }
  };

  const promptDeleteOrder = (orderId) => {
    setConfirmDialog({
      open: true,
      type: "delete",
      message: "Delete this order from your history?",
      confirmText: "Delete",
      onConfirm: async () => {
        try {
          await axios.delete(`http://localhost:5000/api/orders/${orderId}`);
          setOrders((prev) => prev.filter((o) => o._id !== orderId));
          showToast("Order deleted from history.", "success");
        } catch (err) {
          showToast("Failed to delete order.", "error");
        } finally {
          setConfirmDialog((prev) => ({ ...prev, open: false }));
        }
      },
    });
  };

  return (
    <div className="profile-page-wrapper">
      {/* TOP BAR */}
      <header className="shop-navbar">
        <div className="shop-nav-left">
          <Link to="/" className="brand-logo">
            <img src="/images/logo.png" alt="KKWT Logo" className="logo-img" />
            <span>KKWT</span>
          </Link>

          <h1 className="navbar-page-title">Profile</h1>
        </div>

        <nav className="nav-links">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/shop">Shop</NavLink>

          {isAdmin && <NavLink to="/shop/admin">Admin</NavLink>}

          <button
            type="button"
            onClick={promptLogout}
            className="logout-icon-btn"
            title="Logout"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#723d4e"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Logout</span>
          </button>
        </nav>
      </header>

      {/* MAIN SPLIT CONTAINER */}
      <main className="profile-container">
        {/* LEFT: AVATAR & PHOTO BUTTONS */}
        <div className="profile-avatar-section">
          <div className="profile-avatar-circle">
            {form.profileImage ? (
              <img
                src={form.profileImage}
                alt="Profile Avatar"
                className="profile-avatar-img"
              />
            ) : (
              <svg width="165" height="165" viewBox="0 0 24 24" fill="#ffffff">
                <circle cx="12" cy="8" r="4.5" />
                <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
              </svg>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={handleAvatarUpload}
          />

          <button
            type="button"
            className="pill-btn btn-plum profile-action-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            Upload Photo
          </button>

          <button
            type="button"
            className="pill-btn btn-gray profile-action-btn"
            onClick={handleRemoveAvatar}
          >
            Remove Photo
          </button>
        </div>

        {/* RIGHT: CROCHETER INFORMATION OR PURCHASES CARD */}
        <div className="profile-card">
          <div className="profile-card-header">
            <h2>
              {activeTab === "info" ? "Crocheter Information" : "My Purchases"}
            </h2>

            <button
              type="button"
              className="pill-btn btn-plum purchases-toggle-btn"
              onClick={() =>
                setActiveTab((prev) => (prev === "info" ? "purchases" : "info"))
              }
            >
              {activeTab === "info" ? "Purchases" : "Back to Info"}
            </button>
          </div>

          {activeTab === "info" ? (
            <form onSubmit={handleSaveProfile}>
              <div className="form-group">
                <label>Display Name</label>
                <input
                  type="text"
                  placeholder="Enter display name..."
                  value={form.displayName}
                  onChange={(e) =>
                    setForm({ ...form, displayName: e.target.value })
                  }
                />
              </div>

              <div className="form-row-2col">
                <div className="form-group">
                  <label>Username *</label>
                  <input
                    type="text"
                    required
                    value={form.username}
                    onChange={(e) =>
                      setForm({ ...form, username: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Age</label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    placeholder="Enter age..."
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Email Address *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Address</label>
                <input
                  type="text"
                  placeholder="Enter delivery address..."
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label>Mobile Number</label>
                <input
                  type="tel"
                  placeholder="09XX XXX XXXX"
                  value={form.mobileNumber}
                  onChange={(e) =>
                    setForm({ ...form, mobileNumber: e.target.value })
                  }
                />
              </div>

              <div className="save-btn-wrap">
                <button
                  type="submit"
                  className="pill-btn btn-plum save-profile-btn"
                >
                  Save
                </button>
              </div>

              <p className="required-note">* Required fields</p>
            </form>
          ) : (
            <div className="purchases-list-wrap">
              {loadingOrders ? (
                <p className="purchases-empty">Loading your purchases...</p>
              ) : orders.length === 0 ? (
                <p className="purchases-empty">
                  You haven&apos;t placed any orders yet. Visit the{" "}
                  <Link to="/shop" style={{ color: "#723d4e", fontWeight: 700 }}>
                    Shop
                  </Link>{" "}
                  to browse crochet products!
                </p>
              ) : (
                orders.map((order) => {
                  const isEditing = editingOrderId === order._id;
                  const displayItems = isEditing ? editItems : order.items || [];
                  const displayTotal = displayItems.reduce(
                    (sum, item) => sum + Number(item.price || 0),
                    0
                  );

                  return (
                    <div key={order._id} className="purchase-order-card">
                      <div className="purchase-order-top">
                        <div>
                          <span className="purchase-order-id">
                            Order #{order._id.slice(-6).toUpperCase()}
                          </span>
                          <span className="purchase-order-date">
                            {order.createdAt
                              ? new Date(order.createdAt).toLocaleDateString("en-PH", {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })
                              : "Confirmed"}
                          </span>
                        </div>

                        <div style={{ display: "flex", gap: "0.45rem" }}>
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                className="purchase-edit-btn"
                                onClick={() => saveEditedOrder(order._id)}
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                className="purchase-cancel-btn"
                                onClick={cancelEditingOrder}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="purchase-edit-btn"
                                onClick={() => startEditingOrder(order)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="purchase-delete-btn"
                                onClick={() => promptDeleteOrder(order._id)}
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="purchase-payment-row">
                        <span>Payment Method:</span>
                        {isEditing ? (
                          <select
                            className="purchase-payment-select"
                            value={editPaymentMethod}
                            onChange={(e) => setEditPaymentMethod(e.target.value)}
                          >
                            <option value="GCash">GCash</option>
                            <option value="Maya">Maya</option>
                            <option value="Credit/Debit Card">Credit/Debit Card</option>
                            <option value="Cash on Delivery">Cash on Delivery</option>
                          </select>
                        ) : (
                          <strong>{order.paymentMethod || "Standard"}</strong>
                        )}
                      </div>

                      <div className="purchase-items-list">
                        {displayItems.map((item, idx) => (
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

                            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                              <span>₱{item.price}</span>
                              {isEditing && (
                                <button
                                  type="button"
                                  className="purchase-remove-item-btn"
                                  title="Remove item"
                                  onClick={() => removeEditItem(idx)}
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="purchase-order-footer">
                        <span>Total:</span>
                        <strong>₱{isEditing ? displayTotal : order.totalAmount ?? displayTotal}</strong>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </main>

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