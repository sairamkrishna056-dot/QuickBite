
import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:5000/api";

const categories = [
  { name: "Biryani", image: "https://images.unsplash.com/photo-1563379091339-03246963d96c?w=400" },
  { name: "Pizza", image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400" },
  { name: "Burger", image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400" },
  { name: "Dosa", image: "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=400" },
  { name: "Chinese", image: "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=400" },
  { name: "Dessert", image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400" },
];

const fallbackRestaurant =
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900";

const fallbackFood =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600";

function ImageWithFallback({ src, fallback, alt, className }) {
  return (
    <img
      src={src || fallback}
      alt={alt}
      className={className}
      loading="lazy"
      onError={(event) => {
        if (event.currentTarget.dataset.fallbackApplied !== "true") {
          event.currentTarget.dataset.fallbackApplied = "true";
          event.currentTarget.src = fallback;
        }
      }}
    />
  );
}

function App() {
  const [restaurants, setRestaurants] = useState([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  // Cart
  const [cart, setCart] = useState([]);
  const [cartRestaurant, setCartRestaurant] = useState(null);

  // Authentication
  const [token, setToken] = useState(
    () => localStorage.getItem("quickbiteToken") || ""
  );
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("quickbiteUser")) || null;
    } catch {
      return null;
    }
  });

  const [authMode, setAuthMode] = useState("login");
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
  });

  // Checkout
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [orderConfirmation, setOrderConfirmation] = useState(null);

  // Dashboard state (kept separate from the existing storefront UI)
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [dashboardOrders, setDashboardOrders] = useState([]);
  const [availableDeliveryOrders, setAvailableDeliveryOrders] = useState([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState("");
  const [preparationTimes, setPreparationTimes] = useState({});
  const [feedbackForms, setFeedbackForms] = useState({});
  const [adminData, setAdminData] = useState({
    stats: null, users: [], restaurants: [], orders: [], foods: [],
  });

  const dashboardRequest = async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "Dashboard request failed");
    return data;
  };

const loadDashboard = async () => {
  if (!user || !token) return;

  setDashboardLoading(true);
  setDashboardError("");

  try {
    let data;

    if (user.role === "customer") {
      data = await dashboardRequest("/orders/my-orders");

    } else if (user.role === "restaurant") {
      data = await dashboardRequest("/orders/restaurant");

    } else if (user.role === "delivery") {
      const [assignedData, availableData] = await Promise.all([
        dashboardRequest("/orders/delivery/my-orders"),
        dashboardRequest("/orders/delivery/available"),
      ]);

      setAvailableDeliveryOrders(availableData.orders || []);
      data = assignedData;

    } else if (user.role === "admin") {
      const [stats, usersData, restaurantsData, ordersData, foodsData] = await Promise.all([
        dashboardRequest("/admin/dashboard"),
        dashboardRequest("/admin/users"),
        dashboardRequest("/admin/restaurants"),
        dashboardRequest("/admin/orders"),
        dashboardRequest("/admin/foods"),
      ]);
      setAdminData({
        stats,
        users: usersData.users || [],
        restaurants: restaurantsData.restaurants || [],
        orders: ordersData.orders || [],
        foods: foodsData.foods || [],
      });
      data = { orders: [] };

    } else {
      throw new Error("This account role does not have a dashboard.");
    }

    setDashboardOrders(data.orders || []);


  } catch (err) {
    console.error("Dashboard error:", err);
    setDashboardError(err.message);
    setDashboardOrders([]);

  } finally {
    setDashboardLoading(false);
  }
};

  

  useEffect(() => {
    if (dashboardOpen && user) loadDashboard();
    // Intentionally reload when dashboard visibility or signed-in identity changes.
  }, [dashboardOpen, user?._id, token]);

  const updateRestaurantOrder = async (orderId, status) => {
    try {
      const body = { status };
      if (status === "Preparing") {
        const minutes = Number(preparationTimes[orderId] || 30);
        if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180) {
          throw new Error("Preparation time must be between 1 and 180 minutes.");
        }
        body.preparationTimeMinutes = minutes;
      }
      await dashboardRequest(`/orders/restaurant/${orderId}/status`, {
        method: "PUT", body: JSON.stringify(body),
      });
      await loadDashboard();
    } catch (err) { setDashboardError(err.message); }
  };

  const acceptDelivery = async (orderId) => {
    try {
      await dashboardRequest(`/orders/delivery/${orderId}/accept`, { method: "PUT" });
      await loadDashboard();
    } catch (err) { setDashboardError(err.message); }
  };

  const updateDeliveryOrder = async (orderId, status) => {
    try {
      await dashboardRequest(`/orders/delivery/${orderId}/status`, {
        method: "PUT", body: JSON.stringify({ status }),
      });
      await loadDashboard();
    } catch (err) { setDashboardError(err.message); }
  };

  const updateAdminRecord = async (path, payload) => {
    try {
      setDashboardError("");
      await dashboardRequest(path, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      await loadDashboard();
    } catch (err) {
      setDashboardError(err.message || "Unable to update this record.");
    }
  };

  const submitFeedback = async (orderId) => {
    const form = feedbackForms[orderId] || { rating: 5, comment: "" };
    try {
      await dashboardRequest(`/orders/${orderId}/feedback`, {
        method: "POST", body: JSON.stringify(form),
      });
      await loadDashboard();
    } catch (err) { setDashboardError(err.message); }
  };

  // Fetch restaurants and food items
  useEffect(() => {
    const fetchRestaurants = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/restaurants`);

        if (!response.ok) {
          throw new Error("Failed to fetch restaurants");
        }

        const data = await response.json();

        const restaurantsWithFoods = await Promise.all(
          (data.restaurants || []).map(async (restaurant) => {
            const foodResponse = await fetch(
              `${API_URL}/foods/restaurant/${restaurant._id}`
            );

            if (!foodResponse.ok) {
              throw new Error(`Failed to fetch foods for ${restaurant.name}`);
            }

            const foodData = await foodResponse.json();

            return {
              ...restaurant,
              foods: foodData.foods || [],
            };
          })
        );

        setRestaurants(restaurantsWithFoods);
      } catch (err) {
        console.error("Frontend API Error:", err);
        setError(
          "Unable to load restaurants. Please check your backend server."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurants();
  }, []);

  // Clear selected restaurant when cart becomes empty
  useEffect(() => {
    if (cart.length === 0) {
      setCartRestaurant(null);
    }
  }, [cart]);

  // Add item to cart
  const addToCart = (food, restaurant) => {
    if (!food.isAvailable) {
      alert("This food item is currently unavailable.");
      return;
    }

    if (!restaurant.isOpen) {
      alert("This restaurant is currently closed.");
      return;
    }

    if (cartRestaurant && cartRestaurant._id !== restaurant._id) {
      alert("You can order from only one restaurant at a time.");
      return;
    }

    setCartRestaurant(restaurant);

    setCart((previousCart) => {
      const existingItem = previousCart.find(
        (item) => item._id === food._id
      );

      if (existingItem) {
        return previousCart.map((item) =>
          item._id === food._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previousCart, { ...food, quantity: 1 }];
    });
  };

  const increaseQuantity = (foodId) => {
    setCart((previousCart) =>
      previousCart.map((item) =>
        item._id === foodId
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    );
  };

  const decreaseQuantity = (foodId) => {
    setCart((previousCart) =>
      previousCart
        .map((item) =>
          item._id === foodId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (foodId) => {
    setCart((previousCart) =>
      previousCart.filter((item) => item._id !== foodId)
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  // Search and category filtering
  const filteredRestaurants = useMemo(() => {
    return restaurants.filter((restaurant) => {
      const name = restaurant.name || "";
      const cuisines = (restaurant.cuisines || []).join(" ");
      const searchText = search.toLowerCase();

      const matchesSearch =
        name.toLowerCase().includes(searchText) ||
        cuisines.toLowerCase().includes(searchText) ||
        (restaurant.foods || []).some((food) =>
          (food.name || "").toLowerCase().includes(searchText)
        );

      const matchesCategory =
        selectedCategory === "All" ||
        name.toLowerCase().includes(selectedCategory.toLowerCase()) ||
        cuisines.toLowerCase().includes(selectedCategory.toLowerCase()) ||
        (restaurant.foods || []).some((food) =>
          `${food.name || ""} ${food.category || ""}`
            .toLowerCase()
            .includes(selectedCategory.toLowerCase())
        );

      return matchesSearch && matchesCategory;
    });
  }, [restaurants, search, selectedCategory]);

  const displayedFoods = selectedRestaurant?.foods || [];

  // Customer login and registration
  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    const endpoint =
      authMode === "register" ? "/auth/register" : "/auth/login";

    const payload =
      authMode === "register"
        ? authForm
        : {
            email: authForm.email,
            password: authForm.password,
          };

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed");
      }

      if (!data.token || !data.user) {
        throw new Error("Invalid authentication response from server");
      }


      localStorage.setItem("quickbiteToken", data.token);
      localStorage.setItem("quickbiteUser", JSON.stringify(data.user));

      setToken(data.token);
      setUser(data.user);
      setShowAuthModal(false);
      setAuthForm({
        name: "",
        email: "",
        password: "",
        phone: "",
      });
      setAuthError("");
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("quickbiteToken");
    localStorage.removeItem("quickbiteUser");

    setToken("");
    setUser(null);
    setShowCheckoutModal(false);
  };

  // Open checkout
  const openCheckout = () => {
    if (cart.length === 0) {
      alert("Your cart is empty.");
      return;
    }

    if (!token || !user) {
      setAuthMode("login");
      setAuthError("");
      setShowAuthModal(true);
      return;
    }

    setCheckoutError("");
    setShowCheckoutModal(true);
  };

  // Place COD order
  const placeOrder = async (event) => {
    event.preventDefault();
    setCheckoutError("");

    if (!deliveryAddress.trim()) {
      setCheckoutError("Please enter your complete delivery address.");
      return;
    }

    if (!cartRestaurant?._id || cart.length === 0) {
      setCheckoutError("Your cart is empty or restaurant is missing.");
      return;
    }

    setCheckoutLoading(true);

    try {
      const response = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          restaurant: cartRestaurant._id,
          items: cart.map((item) => ({
            food: item._id,
            quantity: item.quantity,
          })),
          deliveryAddress: deliveryAddress.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          logout();
          setAuthMode("login");
          setAuthError("Your session may have expired. Please log in again.");
          setShowAuthModal(true);
          setShowCheckoutModal(false);
        }

        throw new Error(data.message || "Unable to place your order.");
      }

      setOrderConfirmation(data.order);
      setShowCheckoutModal(false);
      setCart([]);
      setSelectedRestaurant(null);
      setDeliveryAddress("");
    } catch (err) {
      setCheckoutError(err.message);
    } finally {
      setCheckoutLoading(false);
    }
  };

  return (
    <div className="app">
      {/* Navbar */}
      <header className="navbar">
        <a className="brand" href="/">
          <span className="brand-icon">Q</span>
          QuickBite
        </a>

        <div className="nav-search">
          <span>⌕</span>
          <input
            type="text"
            placeholder="Search restaurants or cuisines"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="nav-right">
          <span className="delivery-label">
            Fast delivery, great food
          </span>

          <a className="cart-nav-link" href="#cart">
            🛒 Cart ({cartCount})
          </a>

          {user && (
            <button className="login-button" onClick={() => setDashboardOpen((open) => !open)}>
              {dashboardOpen ? "Close Dashboard" : "Dashboard"}
            </button>
          )}

          {user ? (
            <button className="login-button" onClick={logout}>
              Sign out
            </button>
          ) : (
            <button
              className="login-button"
              onClick={() => {
                setAuthMode("login");
                setAuthError("");
                setShowAuthModal(true);
              }}
            >
              Sign in
            </button>
          )}
        </div>
      </header>

      <main>
        {dashboardOpen && user && (
          <section className="qb-dashboard" id="qb-dashboard">
            <div className="qb-dashboard-heading">
              <div>
                <p className="eyebrow">QUICKBITE ACCOUNT</p>
                <h2>{user.role === "restaurant" ? "Restaurant Dashboard" : user.role === "delivery" ? "Delivery Dashboard" : user.role === "admin" ? "Admin Dashboard" : "My Orders"}</h2>
                <p className="section-description">Signed in as {user.name || user.email} · {user.role}</p>
              </div>
              <button className="qb-dashboard-refresh" onClick={loadDashboard} disabled={dashboardLoading}>↻ Refresh</button>
            </div>

            {dashboardError && <p className="qb-dashboard-error">{dashboardError}</p>}
            {dashboardLoading ? <p className="status-message">Loading dashboard...</p> : null}

            {user.role === "admin" ? (
              <div className="qb-admin-dashboard">
                <div className="qb-admin-stats">
                  {[
                    ["Total Users", adminData.stats?.totalUsers],
                    ["Customers", adminData.stats?.totalCustomers],
                    ["Restaurants", adminData.stats?.totalRestaurants],
                    ["Delivery Partners", adminData.stats?.totalDeliveryPartners],
                    ["Food Items", adminData.stats?.totalFoods],
                    ["Total Orders", adminData.stats?.totalOrders],
                    ["Delivered", adminData.stats?.deliveredOrders],
                    ["Pending", adminData.stats?.pendingOrders],
                    ["Revenue", `₹${Number(adminData.stats?.totalRevenue || 0).toLocaleString("en-IN")}`],
                  ].map(([label, value]) => (
                    <article className="qb-admin-stat" key={label}>
                      <span>{label}</span><strong>{value ?? "—"}</strong>
                    </article>
                  ))}
                </div>

                <section className="qb-admin-section">
                  <div className="qb-admin-section-heading"><h3>Users & Delivery Agents</h3><span>{adminData.users.length} accounts</span></div>
                  <div className="qb-admin-table-wrap"><table className="qb-admin-table">
                    <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
                    <tbody>{adminData.users.map((item) => <tr key={item._id}>
                      <td>{item.name}</td><td>{item.email}</td><td>{item.phone || "—"}</td><td><span className="qb-admin-role">{item.role}</span></td>
                      <td><span className={item.isActive === false ? "qb-admin-state is-off" : "qb-admin-state"}>{item.isActive === false ? "Inactive" : "Active"}</span></td>
                      <td>{item.role === "admin" ? "Protected" : <button className="qb-action" onClick={() => updateAdminRecord(`/admin/users/${item._id}/status`, { isActive: item.isActive === false })}>{item.isActive === false ? "Activate" : "Deactivate"}</button>}</td>
                    </tr>)}</tbody>
                  </table></div>
                  {adminData.users.length === 0 && <p className="qb-dashboard-empty">No users found.</p>}
                </section>

                <section className="qb-admin-section">
                  <div className="qb-admin-section-heading"><h3>Restaurants</h3><span>{adminData.restaurants.length} restaurants</span></div>
                  <div className="qb-admin-table-wrap"><table className="qb-admin-table">
                    <thead><tr><th>Restaurant</th><th>Address</th><th>Owner</th><th>Status</th><th>Action</th></tr></thead>
                    <tbody>{adminData.restaurants.map((item) => <tr key={item._id}>
                      <td>{item.name}</td><td>{item.address || "—"}</td><td>{item.owner?.name || item.owner?.email || "—"}</td>
                      <td><span className={item.isOpen === false ? "qb-admin-state is-off" : "qb-admin-state"}>{item.isOpen === false ? "Closed" : "Open"}</span></td>
                      <td><button className="qb-action" onClick={() => updateAdminRecord(`/admin/restaurants/${item._id}/status`, { isOpen: item.isOpen === false })}>{item.isOpen === false ? "Open" : "Close"}</button></td>
                    </tr>)}</tbody>
                  </table></div>
                  {adminData.restaurants.length === 0 && <p className="qb-dashboard-empty">No restaurants found.</p>}
                </section>

                <section className="qb-admin-section">
                  <div className="qb-admin-section-heading"><h3>Food Items</h3><span>{adminData.foods.length} items</span></div>
                  <div className="qb-admin-table-wrap"><table className="qb-admin-table">
                    <thead><tr><th>Food</th><th>Restaurant</th><th>Price</th><th>Availability</th><th>Action</th></tr></thead>
                    <tbody>{adminData.foods.map((item) => <tr key={item._id}>
                      <td>{item.name}</td><td>{item.restaurant?.name || "—"}</td><td>₹{item.price}</td>
                      <td><span className={item.isAvailable === false ? "qb-admin-state is-off" : "qb-admin-state"}>{item.isAvailable === false ? "Unavailable" : "Available"}</span></td>
                      <td><button className="qb-action" onClick={() => updateAdminRecord(`/admin/foods/${item._id}/availability`, { isAvailable: item.isAvailable === false })}>{item.isAvailable === false ? "Enable" : "Disable"}</button></td>
                    </tr>)}</tbody>
                  </table></div>
                  {adminData.foods.length === 0 && <p className="qb-dashboard-empty">No food items found.</p>}
                </section>

                <section className="qb-admin-section">
                  <div className="qb-admin-section-heading"><h3>All Orders</h3><span>{adminData.orders.length} orders</span></div>
                  <div className="qb-admin-table-wrap"><table className="qb-admin-table">
                    <thead><tr><th>Order ID</th><th>Customer</th><th>Restaurant</th><th>Amount</th><th>Payment</th><th>Status</th><th>Date</th></tr></thead>
                    <tbody>{adminData.orders.map((item) => <tr key={item._id}>
                      <td>#{item._id?.slice(-7)}</td><td>{item.customer?.name || item.customer?.email || "—"}</td><td>{item.restaurant?.name || "—"}</td>
                      <td>₹{item.totalAmount}</td><td>{item.paymentMethod || "COD"}</td><td><span className="qb-admin-role">{item.status}</span></td>
                      <td>{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : "—"}</td>
                    </tr>)}</tbody>
                  </table></div>
                  {adminData.orders.length === 0 && <p className="qb-dashboard-empty">No orders found.</p>}
                </section>
              </div>
            ) : user.role === "delivery" ? (
              <>
                <h3 className="qb-dashboard-subtitle">Available deliveries</h3>
                <p className="qb-dashboard-note">Ready orders available for pickup are shown below.</p>
                {availableDeliveryOrders.map((order) => (
                  <article className="qb-order-card" key={`available-${order._id}`}>
                    <div className="qb-order-top"><strong>Order #{order._id?.slice(-7)}</strong><span className="qb-status">Ready for pickup</span></div>
                    <p>{order.restaurant?.name || "Restaurant"} · ₹{order.totalAmount}</p>
                    <p>{order.deliveryAddress}</p>
                    <button className="qb-action" onClick={() => acceptDelivery(order._id)}>Accept Delivery</button>
                  </article>
                ))}
                {dashboardOrders.length === 0 && availableDeliveryOrders.length === 0 && !dashboardLoading ? <p className="qb-dashboard-empty">No available or assigned deliveries right now.</p> : null}
                <h3 className="qb-dashboard-subtitle">My assigned deliveries</h3>
                {dashboardOrders.map((order) => (
                  <article className="qb-order-card" key={order._id}>
                    <div className="qb-order-top"><strong>Order #{order._id?.slice(-7)}</strong><span className="qb-status">{order.status}</span></div>
                    <p>{order.restaurant?.name || "Restaurant"} · ₹{order.totalAmount}</p>
                    <p>{order.deliveryAddress}</p>
                    {order.status === "Ready" && order.deliveryPartner && <button className="qb-action" onClick={() => updateDeliveryOrder(order._id, "Picked Up")}>Mark Picked Up</button>}
                    {order.status === "Picked Up" && <button className="qb-action" onClick={() => updateDeliveryOrder(order._id, "Delivered")}>Mark Delivered</button>}
                  </article>
                ))}
              </>
            ) : (
              <>
                {dashboardOrders.length === 0 && !dashboardLoading && <p className="qb-dashboard-empty">No orders to display yet.</p>}
                {dashboardOrders.map((order) => (
                  <article className="qb-order-card" key={order._id}>
                    <div className="qb-order-top"><strong>Order #{order._id?.slice(-7)}</strong><span className="qb-status">{order.status}</span></div>
                    <p>{order.restaurant?.name || "Restaurant"} · ₹{order.totalAmount} · {order.paymentMethod || "COD"}</p>
                    <p>{order.deliveryAddress}</p>
                    <div className="qb-order-items">{(order.items || []).map((item, index) => <span key={item._id || index}>{item.food?.name || item.name || "Food item"} × {item.quantity}</span>)}</div>
                    {user.role === "restaurant" && (
                      <div className="qb-order-actions">
                        {order.status === "Placed" && <><button className="qb-action" onClick={() => updateRestaurantOrder(order._id, "Accepted")}>Accept</button><button className="qb-action qb-action-muted" onClick={() => updateRestaurantOrder(order._id, "Rejected")}>Reject</button></>}
                        {order.status === "Accepted" && <><label>Preparation (minutes)<input type="number" min="1" max="180" value={preparationTimes[order._id] || 30} onChange={(e) => setPreparationTimes((prev) => ({ ...prev, [order._id]: e.target.value }))} /></label><button className="qb-action" onClick={() => updateRestaurantOrder(order._id, "Preparing")}>Start Preparing</button></>}
                        {order.status === "Preparing" && <button className="qb-action" onClick={() => updateRestaurantOrder(order._id, "Ready")}>Mark Ready</button>}
                      </div>
                    )}
                    {user.role === "customer" && (
                      <>
                        <div className="qb-progress"><span>Placed</span><span>Accepted</span><span>Preparing</span><span>Ready</span><span>Picked Up</span><span>Delivered</span></div>
                        {order.estimatedReadyAt && <p className="qb-dashboard-note">Estimated ready: {new Date(order.estimatedReadyAt).toLocaleString()}</p>}
                        {order.status === "Delivered" && !order.feedback?.submittedAt && (
                          <div className="qb-feedback"><strong>Rate your order</strong><select value={feedbackForms[order._id]?.rating || 5} onChange={(e) => setFeedbackForms((prev) => ({ ...prev, [order._id]: { ...(prev[order._id] || { comment: "" }), rating: Number(e.target.value) } }))}><option value="5">5 - Excellent</option><option value="4">4 - Good</option><option value="3">3 - Average</option><option value="2">2 - Poor</option><option value="1">1 - Bad</option></select><textarea placeholder="Write a review (optional)" value={feedbackForms[order._id]?.comment || ""} onChange={(e) => setFeedbackForms((prev) => ({ ...prev, [order._id]: { ...(prev[order._id] || { rating: 5 }), comment: e.target.value } }))} /><button className="qb-action" onClick={() => submitFeedback(order._id)}>Submit Review</button></div>
                        )}
                        {order.feedback?.submittedAt && <p className="qb-dashboard-note">Your rating: {order.feedback.rating}/5 · Review submitted</p>}
                      </>
                    )}
                  </article>
                ))}
              </>
            )}
          </section>
        )}
        {(!user || user.role === "customer") && (
          <>
        {/* Hero */}
        <section className="hero">
          <div className="hero-content">
            <p className="hero-tag">GOOD FOOD. GOOD MOOD.</p>

            <h1>
              Delicious food,
              <br />
              delivered to your door.
            </h1>

            <p className="hero-description">
              Discover restaurants and order your favourite meals with
              QuickBite.
            </p>

            <a href="#restaurants" className="hero-button">
              Explore restaurants
            </a>
          </div>
        </section>

        {/* Categories */}
        <section className="category-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">WHAT ARE YOU CRAVING?</p>
              <h2>Explore food categories</h2>
            </div>
          </div>

          <div className="category-grid">
            <button
              className={`category-card ${
                selectedCategory === "All" ? "active" : ""
              }`}
              onClick={() => setSelectedCategory("All")}
            >
              <span className="category-all">🍽️</span>
              <span>All</span>
            </button>

            {categories.map((category) => (
              <button
                className={`category-card ${
                  selectedCategory === category.name ? "active" : ""
                }`}
                key={category.name}
                onClick={() => setSelectedCategory(category.name)}
              >
                <ImageWithFallback
                  src={category.image}
                  fallback={fallbackFood}
                  alt={category.name}
                />
                <span>{category.name}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Restaurants */}
        <section className="restaurant-section" id="restaurants">
          <div className="section-heading">
            <div>
              <p className="eyebrow">HANDPICKED FOR YOU</p>
              <h2>Restaurants to explore</h2>
              <p className="section-description">
                Great food is just around the corner.
              </p>
            </div>

            <span className="restaurant-count">
              {filteredRestaurants.length} restaurants
            </span>
          </div>

          {loading && (
            <p className="status-message">Loading restaurants...</p>
          )}

          {!loading && error && (
            <div className="empty-state">
              <span>⚠️</span>
              <h3>Something went wrong</h3>
              <p>{error}</p>
              <button onClick={() => window.location.reload()}>
                Try again
              </button>
            </div>
          )}

          {!loading && !error && filteredRestaurants.length === 0 && (
            <div className="empty-state">
              <span>🍽️</span>
              <h3>No restaurants found</h3>
              <p>Try another search or category.</p>
              <button
                onClick={() => {
                  setSearch("");
                  setSelectedCategory("All");
                }}
              >
                Show all restaurants
              </button>
            </div>
          )}

          {!loading && !error && filteredRestaurants.length > 0 && (
            <div className="restaurant-grid">
              {filteredRestaurants.map((restaurant) => (
                <article
                  className="restaurant-card"
                  key={restaurant._id}
                  onClick={() => setSelectedRestaurant(restaurant)}
                >
                  <div className="restaurant-image">
                    <ImageWithFallback
                      src={restaurant.image}
                      fallback={fallbackRestaurant}
                      alt={restaurant.name}
                    />
                    <span className="image-label">QUICKBITE</span>
                  </div>

                  <div className="restaurant-info">
                    <h3>{restaurant.name}</h3>

                    <p className="restaurant-meta">
                      <span>⭐ {restaurant.rating || "New"}</span>
                      <span>{restaurant.deliveryTimeMins || 30} mins</span>
                    </p>

                    <p className="restaurant-cuisine">
                      {(restaurant.cuisines || []).join(", ") ||
                        "Various cuisines"}
                    </p>

                    <p className="restaurant-address">
                      📍 {restaurant.address || "Location not provided"}
                    </p>

                    <span
                      className={`restaurant-status ${
                        restaurant.isOpen ? "open" : "closed"
                      }`}
                    >
                      {restaurant.isOpen ? "Open" : "Closed"}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Food Menu */}
        {selectedRestaurant && (
          <section className="food-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">FRESH FROM THE KITCHEN</p>
                <h2>{selectedRestaurant.name} — Menu</h2>
                <p className="section-description">
                  {displayedFoods.length} menu items
                </p>
              </div>

              <button
                className="close-menu"
                onClick={() => setSelectedRestaurant(null)}
              >
                Close menu ✕
              </button>
            </div>

            {displayedFoods.length === 0 ? (
              <p className="status-message">
                No food items found for this restaurant.
              </p>
            ) : (
              <div className="food-grid">
                {displayedFoods.map((food) => (
                  <article className="food-card" key={food._id}>
                    <ImageWithFallback
                      src={food.image}
                      fallback={fallbackFood}
                      alt={food.name}
                    />

                    <div className="food-info">
                      <h3>{food.name}</h3>
                      <p>{food.description}</p>

                      <p className="restaurant-cuisine">
                        {food.category || "Food"}
                      </p>

                      <div className="food-bottom">
                        <strong>₹{food.price}</strong>

                        <span
                          className={
                            food.isAvailable ? "available" : "unavailable"
                          }
                        >
                          {food.isAvailable ? "Available" : "Unavailable"}
                        </span>
                      </div>

                      <button
                        className="add-cart-button"
                        disabled={!food.isAvailable || !selectedRestaurant.isOpen}
                        onClick={() => addToCart(food, selectedRestaurant)}
                      >
                        {!selectedRestaurant.isOpen
                          ? "Restaurant Closed"
                          : !food.isAvailable
                          ? "Unavailable"
                          : cart.some((item) => item._id === food._id)
                          ? `+ Add More (${cart.find((item) => item._id === food._id).quantity})`
                          : "+ Add to Cart"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Shopping Cart */}
        <section className="cart-section" id="cart">
          <div className="section-heading">
            <div>
              <p className="eyebrow">YOUR ORDER</p>
              <h2>Shopping Cart ({cartCount})</h2>
            </div>
          </div>

          <div className="cart-container">
            {cart.length === 0 ? (
              <div className="empty-cart">
                <span>🛒</span>
                <h3>Your cart is empty</h3>
                <p>Add delicious food from a restaurant to get started.</p>
                <a href="#restaurants" className="continue-shopping">
                  Explore Restaurants
                </a>
              </div>
            ) : (
              <>
                <p className="cart-restaurant">
                  Restaurant: {cartRestaurant?.name}
                </p>

                {cart.map((item) => (
                  <div className="cart-item" key={item._id}>
                    <div className="cart-item-details">
                      <h3>{item.name}</h3>
                      <p>₹{item.price} per item</p>
                      <strong>
                        Subtotal: ₹{item.price * item.quantity}
                      </strong>
                    </div>

                    <div className="cart-actions">
                      <button onClick={() => decreaseQuantity(item._id)}>
                        −
                      </button>

                      <span>{item.quantity}</span>

                      <button onClick={() => increaseQuantity(item._id)}>
                        +
                      </button>

                      <button
                        className="remove-cart-button"
                        onClick={() => removeFromCart(item._id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}

                <div className="cart-total">
                  <h3>Total Amount: ₹{cartTotal}</h3>
                  <p>Payment method: Cash on Delivery (COD)</p>

                  <button
                    className="clear-cart-button"
                    onClick={clearCart}
                  >
                    Clear Cart
                  </button>

                  <button
                    className="checkout-button"
                    onClick={openCheckout}
                  >
                    Proceed to Checkout
                  </button>
                </div>
              </>
            )}
          </div>
        </section>
          </>
        )}
      </main>

      {/* Authentication Modal */}
      {showAuthModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowAuthModal(false)}
        >
          <div
            className="modal-box"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setShowAuthModal(false)}
            >
              ✕
            </button>

            <h2>
              {authMode === "login" ? "Customer Login" : "Create Account"}
            </h2>

            <p className="modal-description">
              {authMode === "login"
                ? "Sign in to continue with your order."
                : "Register as a customer to order food."}
            </p>

            <form onSubmit={handleAuthSubmit}>
              {authMode === "register" && (
                <>
                  <label>Full Name</label>
                  <input
                    type="text"
                    value={authForm.name}
                    onChange={(event) =>
                      setAuthForm({
                        ...authForm,
                        name: event.target.value,
                      })
                    }
                    required
                  />

                  <label>Phone Number</label>
                  <input
                    type="tel"
                    value={authForm.phone}
                    onChange={(event) =>
                      setAuthForm({
                        ...authForm,
                        phone: event.target.value,
                      })
                    }
                  />
                </>
              )}

              <label>Email Address</label>
              <input
                type="email"
                value={authForm.email}
                onChange={(event) =>
                  setAuthForm({
                    ...authForm,
                    email: event.target.value,
                  })
                }
                required
              />

              <label>Password</label>
              <input
                type="password"
                value={authForm.password}
                onChange={(event) =>
                  setAuthForm({
                    ...authForm,
                    password: event.target.value,
                  })
                }
                minLength={8}
                required
              />

              {authError && (
                <p className="form-error">{authError}</p>
              )}

              <button
                type="submit"
                className="modal-submit"
                disabled={authLoading}
              >
                {authLoading
                  ? "Please wait..."
                  : authMode === "login"
                  ? "Login"
                  : "Register"}
              </button>
            </form>

            <p className="auth-switch">
              {authMode === "login"
                ? "Don't have an account?"
                : "Already have an account?"}

              <button
                onClick={() => {
                  setAuthMode(
                    authMode === "login" ? "register" : "login"
                  );
                  setAuthError("");
                }}
              >
                {authMode === "login" ? "Register" : "Login"}
              </button>
            </p>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {showCheckoutModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowCheckoutModal(false)}
        >
          <div
            className="modal-box checkout-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setShowCheckoutModal(false)}
            >
              ✕
            </button>

            <h2>Complete Your Order</h2>

            <p className="modal-description">
              Customer: {user?.name}
            </p>

            <form onSubmit={placeOrder}>
              <label>Delivery Address</label>

              <textarea
                value={deliveryAddress}
                onChange={(event) =>
                  setDeliveryAddress(event.target.value)
                }
                placeholder="Enter house number, street, area, city and PIN code"
                rows={4}
                required
              />

              <div className="checkout-summary">
                <p>Restaurant: {cartRestaurant?.name}</p>
                <p>Total items: {cartCount}</p>
                <h3>Total: ₹{cartTotal}</h3>
                <p>Payment: Cash on Delivery</p>
              </div>

              {checkoutError && (
                <p className="form-error">{checkoutError}</p>
              )}

              <button
                type="submit"
                className="modal-submit"
                disabled={checkoutLoading}
              >
                {checkoutLoading
                  ? "Placing Order..."
                  : "Confirm COD Order"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Order Success */}
      {orderConfirmation && (
        <div className="modal-overlay">
          <div className="modal-box success-modal">
            <div className="success-icon">✓</div>

            <h2>Order Placed Successfully!</h2>

            <p>Your order has been saved successfully.</p>

            <div className="checkout-summary">
              <p>
                Order ID: <strong>{orderConfirmation._id}</strong>
              </p>
              <p>
                Amount: <strong>₹{orderConfirmation.totalAmount}</strong>
              </p>
              <p>
                Payment: <strong>Cash on Delivery</strong>
              </p>
              <p>
                Status: <strong>{orderConfirmation.status}</strong>
              </p>
            </div>

            <button
              className="modal-submit"
              onClick={() => setOrderConfirmation(null)}
            >
              Continue Shopping
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="footer">
        <a className="brand footer-brand" href="/">
          <span className="brand-icon">Q</span>
          QuickBite
        </a>

        <p>Good food. Fast delivery. Every time.</p>
        <p>© {new Date().getFullYear()} QuickBite</p>
      </footer>
    </div>
  );
}

export default App;
