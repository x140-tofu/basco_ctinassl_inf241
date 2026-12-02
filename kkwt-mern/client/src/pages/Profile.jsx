import { useState, useEffect, useRef } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import axios from "axios";

export default function Profile({ user, setUser }) {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState("profile"); // "profile" | "purchases"
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [editingOrderId, setEditingOrderId] = useState(null);
  const [editPaymentMethod, setEditPaymentMethod] = useState("");
  const [editItems, setEditItems] = useState([]);

  const startEditingOrder = (order) => {
    setEditingOrderId(order._id);
    setEditPaymentMethod(order.paymentMethod || "GCash");
    setEditItems(order.items ? [...order.items] : []);
  };

  const cancelEditingOrder = () => {
    setEditingOrderId(null);
    setEditPaymentMethod("");
    setEditItems([]);
  };

  const handleRemoveEditItem = (indexToRemove) => {
    if (editItems.length <= 1) {
      alert("An order must have at least 1 item. Use Delete to remove the entire order.");
      return;
    }
    setEditItems((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleUpdateOrder = async (orderId) => {
    try {
      const res = await axios.put(`http://localhost:5000/api/orders/${orderId}`, {
        paymentMethod: editPaymentMethod,
        items: editItems,
      });

      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? res.data : o))
      );
      cancelEditingOrder();
      alert("Purchase updated in MongoDB!");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update order.");
    }
  };

  const [form, setForm] = useState({
    displayName: user?.displayName || "",
    username: user?.username || "",
    age: user?.age || "",
    email: user?.email || "",
    address: user?.address || "",
    mobileNumber: user?.mobileNumber || "",
    profileImage: user?.profileImage || "",
  });

  useEffect(() => {
    const userId = user?._id || user?.id;
    if (!userId) {
      navigate("/login");
      return;
    }

    setForm((prev) => ({
      ...prev,
      displayName: user.displayName || prev.displayName,
      username: user.username || prev.username,
      age: user.age || prev.age,
      email: user.email || prev.email,
      address: user.address || prev.address,
      mobileNumber: user.mobileNumber || prev.mobileNumber,
      profileImage: user.profileImage || prev.profileImage,
    }));

    axios
      .get(`http://localhost:5000/api/users/${userId}`)
      .then((res) => {
        const dbUser = res.data;
        setForm({
          displayName: dbUser.displayName || "",
          username: dbUser.username || "",
          age: dbUser.age || "",
          email: dbUser.email || "",
          address: dbUser.address || "",
          mobileNumber: dbUser.mobileNumber || "",
          profileImage: dbUser.profileImage || "",
        });
      })
      .catch((err) => console.error("Error fetching profile:", err));
  }, [user?._id, user?.id]);

  // Fetch confirmed orders from MongoDB when switching to Purchases
  const fetchOrders = async () => {
    setLoadingOrders(true);
    try {
      const res = await axios.get("http://localhost:5000/api/orders");
      const allOrders = Array.isArray(res.data) ? res.data : [];
      const userId = user?._id || user?.id;

      // Show orders matching this user (or orders without userId if created earlier)
      const userOrders = allOrders.filter(
        (order) =>
          order.userId === userId ||
          order.customerName === user?.username ||
          order.username === user?.username ||
          order.email === user?.email
      );
      setOrders(userOrders);
    } catch (err) {
      console.error("Error fetching purchases:", err);
    } finally {
      setLoadingOrders(false);
    }
  };

  const handleOpenPurchases = () => {
    setActiveTab("purchases");
    fetchOrders();
  };

  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm("Delete this confirmed order from your purchases?")) return;
    try {
      await axios.delete(`http://localhost:5000/api/orders/${orderId}`);
      setOrders((prev) => prev.filter((o) => o._id !== orderId));
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete order.");
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setForm((prev) => ({ ...prev, profileImage: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setForm((prev) => ({ ...prev, profileImage: "" }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const userId = user?._id || user?.id;
    if (!userId) return;

    try {
      const res = await axios.put(`http://localhost:5000/api/users/${userId}`, form);
      const updatedUser = res.data;
      setUser(updatedUser);
      localStorage.setItem("kkwt_user", JSON.stringify(updatedUser));
      alert("Crocheter Information saved!");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save profile.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("kkwt_user");
    localStorage.removeItem("kkwt_token");
    localStorage.removeItem("kkwt_cart");
    setUser(null);
    navigate("/login");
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

          <h1 className="navbar-page-title">Account Profile</h1>
        </div>

        <nav className="nav-links">
          <NavLink to="/" end>Home</NavLink>
          <a href="#about">About</a>
          <NavLink to="/shop">Shop</NavLink>
          <a href="#blog">Blog</a>

          <button type="button" onClick={handleLogout} className="logout-icon-btn" title="Logout">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#723d4e" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Logout</span>
          </button>
        </nav>
      </header>

      {/* MAIN CONTENT */}
      <main className="profile-container">
        {/* LEFT: AVATAR UPLOAD / REMOVE */}
        <div className="profile-avatar-section">
          <div className="profile-avatar-circle">
            {form.profileImage ? (
              <img src={form.profileImage} alt="Profile" className="profile-avatar-img" />
            ) : (
              <svg viewBox="0 0 24 24" fill="#e5e5e5" width="210" height="210">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
              </svg>
            )}
          </div>

          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            style={{ display: "none" }}
            onChange={handleImageUpload}
          />

          <button
            type="button"
            className="pill-btn btn-plum profile-action-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            Upload an Image
          </button>

          <button
            type="button"
            className="pill-btn btn-gray profile-action-btn"
            onClick={handleRemoveImage}
          >
            Remove
          </button>
        </div>

        {/* RIGHT: CROCHETER INFORMATION / PURCHASES CARD */}
        <div className="profile-card">
          <div className="profile-card-header">
            <h2>{activeTab === "profile" ? "Crocheter Information:" : "Confirmed Purchases:"}</h2>

            {activeTab === "profile" ? (
              <button
                type="button"
                className="pill-btn btn-plum purchases-toggle-btn"
                onClick={handleOpenPurchases}
              >
                Purchases
              </button>
            ) : (
              <button
                type="button"
                className="pill-btn btn-gray purchases-toggle-btn"
                onClick={() => setActiveTab("profile")}
              >
                ← Back to Info
              </button>
            )}
          </div>

          {activeTab === "profile" ? (
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Display Name</label>
                <input
                  type="text"
                  placeholder="Enter Display Name..."
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                />
              </div>

              <div className="form-row-2col">
                <div className="form-group">
                  <label>Username *</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter Username..."
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Age</label>
                  <input
                    type="number"
                    placeholder="Enter Age..."
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Email *</label>
                <input
                  type="email"
                  required
                  placeholder="Enter Email..."
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Address *</label>
                <input
                  type="text"
                  required
                  placeholder="Enter Address..."
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Mobile Number *</label>
                <input
                  type="tel"
                  required
                  placeholder="09XXXXXXXXX"
                  value={form.mobileNumber}
                  onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                />
              </div>

              <div className="save-btn-wrap">
                <button type="submit" className="pill-btn btn-plum save-profile-btn">
                  SAVE
                </button>
              </div>

              <p className="required-note">* Required Fields</p>
            </form>
          ) : (
            <div className="purchases-list-wrap">
              {loadingOrders ? (
                <p className="purchases-empty">Loading your confirmed orders...</p>
              ) : orders.length === 0 ? (
                <p className="purchases-empty">No confirmed purchases yet.</p>
              ) : (
                orders.map((order) => {
                  const isEditing = editingOrderId === order._id;
                  const displayedItems = isEditing ? editItems : order.items || [];
                  const displayedTotal = isEditing
                    ? editItems.reduce((sum, i) => sum + Number(i.price || 0), 0)
                    : order.totalAmount ??
                      (order.items || []).reduce((sum, i) => sum + Number(i.price || 0), 0);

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
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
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
                                onClick={() => handleUpdateOrder(order._id)}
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
                                onClick={() => handleDeleteOrder(order._id)}
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Payment Method Row */}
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
                          </select>
                        ) : (
                          <strong>{order.paymentMethod || "Standard"}</strong>
                        )}
                      </div>

                      {/* Items List */}
                      <div className="purchase-items-list">
                        {displayedItems.map((item, idx) => (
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

                            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                              <span>₱{item.price}</span>
                              {isEditing && (
                                <button
                                  type="button"
                                  className="purchase-remove-item-btn"
                                  title="Remove item from order"
                                  onClick={() => handleRemoveEditItem(idx)}
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="purchase-order-footer">
                        <span>Total Paid:</span>
                        <strong>₱{displayedTotal}</strong>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}