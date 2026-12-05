import { useEffect, useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import axios from "axios";

const API_URL = "http://localhost:5000/api/products";

export default function Shop({ user, cart, setCart }) {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const isAdmin = user?.username?.toLowerCase() === "admin";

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

  const handleAddToCart = (product) => {
    const availableStock = product.stock ?? 0;
    const inCartCount = cart.filter(
      (c) => (c.productId || c.patternId) === product._id
    ).length;

    if (availableStock <= 0) {
      alert(`"${product.name}" is currently out of stock.`);
      return;
    }

    if (inCartCount >= availableStock) {
      alert(`You already have all ${availableStock} available "${product.name}" item(s) in your cart.`);
      return;
    }

    const cartItem = {
      productId: product._id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
    };
    setCart((prev) => [...prev, cartItem]);
    alert(`Added "${product.name}" to your cart!`);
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
              placeholder="Search product..."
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
          <a href="#about">About</a>
          <NavLink to="/shop">Shop</NavLink>
          <a href="#blog">Blog</a>

          {isAdmin && (
            <Link to="/shop/admin" className="crud-btn">
              Admin Panel
            </Link>
          )}

          {user ? (
            <Link to="/profile" className="pill-btn btn-plum">
              {user.displayName || user.username}
            </Link>
          ) : (
            <Link to="/signup" className="pill-btn btn-plum">
              Sign Up
            </Link>
          )}
        </nav>
      </header>

      {/* MAIN CONTENT */}
      <main className="shop-container">
        <div className="shop-header-row">
          <h1 className="shop-title">Crochet Products</h1>

          <div className="shop-header-actions">
            <button
              className="cart-header-btn"
              title="View Cart"
              onClick={() => navigate("/cart")}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="#723d4e">
                <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zm10 0c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2zM7.17 14.75l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0 0 20 4H5.21l-.94-2H1v2h2l3.6 7.59-1.35 2.44C4.52 15.37 5.48 17 7 17h12v-2H7.42c-.14 0-.25-.11-.25-.25z" />
              </svg>
              {cart.length > 0 && <span className="cart-badge">{cart.length}</span>}
            </button>
          </div>
        </div>

        {/* 3-COLUMN CARDS GRID */}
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

                <div className="pattern-footer">
                  <span className="pattern-price">₱{item.price}</span>
                  <div className="card-actions">
                    <button
                      className="cart-plus-btn"
                      title={isOutOfStock ? "Out of Stock" : "Add to Cart"}
                      disabled={isOutOfStock}
                      onClick={() => handleAddToCart(item)}
                    >
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#8a6c75" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="9" cy="20" r="1.5" />
                        <circle cx="18" cy="20" r="1.5" />
                        <path d="M2 3h3l2.4 11.2a1 1 0 0 0 1 .8h9.8a1 1 0 0 0 .97-.76L21 7H6" />
                        <line x1="13" y1="2" x2="13" y2="6" />
                        <line x1="11" y1="4" x2="15" y2="4" />
                      </svg>
                    </button>
                    <button
                      className="pill-btn btn-plum buy-now-btn"
                      disabled={isOutOfStock}
                      style={isOutOfStock ? { opacity: 0.5, cursor: "not-allowed" } : {}}
                      onClick={() => handleAddToCart(item)}
                    >
                      {isOutOfStock ? "Sold Out" : "Buy now!"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}