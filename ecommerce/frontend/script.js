// ================= SWITCH SECTIONS =================
function showSection(id) {
    console.log("Clicked:", id);

    document.querySelectorAll(".section").forEach(sec => {
        sec.classList.remove("active");
    });

    const section = document.getElementById(id);
    if (section) section.classList.add("active");

    document.querySelectorAll(".menu-item").forEach(item => item.classList.remove("active"));
    const activeMenuItem = document.querySelector(`.menu-item[data-section='${id}']`);
    if (activeMenuItem) activeMenuItem.classList.add("active");

    if (id === "dashboard") loadDashboard();
    if (id === "discover") loadDiscover();
    if (id === "products") loadProducts();
    if (id === "sales") loadSales();
    if (id === "team") loadTeam();
    if (id === "email") loadEmail();
    if (id === "checkout") loadCheckout();
}

// ================= DASHBOARD =================
async function loadDashboard() {
    try {
        document.getElementById("dashboard").innerHTML = `
            <div class="hero">
                <div class="hero-badge">WELCOME</div>
                <div class="hero-title">🛍 Welcome to E‑Commerce Website</div>
                <div class="hero-subtitle">Manage products, cart, checkout, and track sales in one place.</div>
                <div class="chips" style="margin-top:12px;">
                    <span class="chip">Products</span>
                    <span class="chip">Cart</span>
                    <span class="chip">Checkout</span>
                    <span class="chip">Sales</span>
                </div>
            </div>

            <div class="grid" style="margin-top:16px;">
                <div class="card stat"><div><div class="label">Cart Items</div><div class="value">...</div></div><div>🛒</div></div>
                <div class="card stat"><div><div class="label">Cart Total</div><div class="value">...</div></div><div>💳</div></div>
                <div class="card stat"><div><div class="label">Total Products</div><div class="value">...</div></div><div>📦</div></div>
                <div class="card stat"><div><div class="label">Total Revenue</div><div class="value">...</div></div><div>💰</div></div>
            </div>

            <div class="section-title">Sales Graph (Recent Orders)</div>
            <div class="card">
                <div class="chart" id="sales-chart">
                    <div class="chart-empty">Place an order to see the graph</div>
                </div>
            </div>

            <div class="section-title">Add Your Own Images</div>
            <div class="grid">
                <div class="card">
                    ✅ Put images in <b>ecommerce/backend/IMGES</b>
                    <div style="opacity:.75;font-weight:600;margin-top:6px;">Example: <i>shoes.jpeg</i>, <i>watch.jpg</i></div>
                </div>
                <div class="card">
                    ✅ Open <b>http://localhost:5000/add-sample</b>
                    <div style="opacity:.75;font-weight:600;margin-top:6px;">It will create products for each image</div>
                </div>
                <div class="card">
                    ✅ Refresh Products page
                    <div style="opacity:.75;font-weight:600;margin-top:6px;">Your exact images will show</div>
                </div>
            </div>

            <div class="section-title">Product Preview</div>
            <div class="thumbs" id="product-thumbs"></div>

            <div class="section-title">Recent Cart Items</div>
            <div class="list" id="recent-cart"></div>
        `;

        const [cartRes, productsRes, salesRes] = await Promise.all([
            fetch("http://localhost:5000/cart"),
            fetch("http://localhost:5000/products"),
            fetch("http://localhost:5000/sales-summary")
        ]);

        const cart = await cartRes.json();
        const products = await productsRes.json();
        const sales = await salesRes.json();

        const cartItems = Array.isArray(cart) ? cart : [];
        const productsItems = Array.isArray(products) ? products : [];
        const cartTotal = cartItems.reduce((sum, item) => sum + (Number(item.price) || 0), 0);

        const stats = document.querySelectorAll("#dashboard .stat .value");
        if (stats[0]) stats[0].textContent = cartItems.length;
        if (stats[1]) stats[1].textContent = `₹${cartTotal}`;
        if (stats[2]) stats[2].textContent = productsItems.length;
        if (stats[3]) stats[3].textContent = sales?.success ? `₹${sales.totalRevenue}` : "—";

        const recentCart = document.getElementById("recent-cart");
        if (recentCart) {
            if (cartItems.length === 0) {
                recentCart.innerHTML = `<div class="card">Your cart is empty</div>`;
            } else {
                const top = cartItems.slice(-6).reverse();
                recentCart.innerHTML = top
                    .map((item) => `<div class="card">${item.name} <span style="opacity:.7;">•</span> ₹${item.price}</div>`)
                    .join("");
            }
        }

        const thumbs = document.getElementById("product-thumbs");
        if (thumbs) {
            if (productsItems.length === 0) {
                thumbs.innerHTML = `<div class="card">No products yet</div>`;
            } else {
                const topProducts = productsItems.slice(0, 8);
                thumbs.innerHTML = topProducts
                    .map((p) => {
                        const imageUrl = (typeof p.image === "string" && p.image.startsWith("/"))
                            ? `http://localhost:5000${p.image}`
                            : p.image;
                        return `
                            <div class="thumb card">
                                <img src="${imageUrl}" alt="${p.name}" onerror="this.src='https://picsum.photos/200'" />
                                <div class="thumb-name">${p.name}</div>
                            </div>
                        `;
                    })
                    .join("");
            }
        }

        const chart = document.getElementById("sales-chart");
        if (chart && sales?.success) {
            const recent = Array.isArray(sales.recentOrders) ? sales.recentOrders : [];
            if (recent.length === 0) {
                chart.innerHTML = `<div class="chart-empty">No orders yet</div>`;
            } else {
                const totals = recent.map((o) => Number(o.total) || 0).reverse();
                const max = Math.max(...totals, 1);
                chart.innerHTML = `
                    <div class="bars">
                        ${totals
                            .map((t, i) => {
                                const h = Math.round((t / max) * 100);
                                return `
                                    <div class="bar" title="₹${t}">
                                        <div class="bar-fill" style="height:${h}%;"></div>
                                        <div class="bar-label">#${i + 1}</div>
                                    </div>
                                `;
                            })
                            .join("")}
                    </div>
                `;
            }
        }
    } catch (err) {
        console.log(err);
    }
}

// ================= DISCOVER =================
function loadDiscover() {
    document.getElementById("discover").innerHTML = `
        <div class="hero">
            <div class="hero-badge">DISCOVER</div>
            <div class="hero-title">🔍 Discover New Items</div>
            <div class="hero-subtitle">Browse categories, find trending products, and shop faster.</div>
            <div class="chips" style="margin-top:12px;">
                <span class="chip">Trending</span>
                <span class="chip">Electronics</span>
                <span class="chip">Fashion</span>
                <span class="chip">Daily Deals</span>
            </div>
        </div>

        <div class="section-title">Featured Categories</div>
        <div class="grid">
            <div class="card">📱 Electronics<br><span style="opacity:.75;font-weight:600;">Gadgets, accessories, more</span></div>
            <div class="card">👟 Fashion<br><span style="opacity:.75;font-weight:600;">Shoes, t-shirts, styles</span></div>
            <div class="card">⌚ Accessories<br><span style="opacity:.75;font-weight:600;">Watches, sunglasses</span></div>
            <div class="card">🎁 Deals<br><span style="opacity:.75;font-weight:600;">Best value picks</span></div>
        </div>

        <div class="section-title">Quick Highlights</div>
        <div class="grid">
            <div class="card">✅ Secure checkout</div>
            <div class="card">✅ Fast cart experience</div>
            <div class="card">✅ Live sales tracking</div>
            <div class="card">✅ Local images supported</div>
        </div>

        <div class="section-title">Gallery</div>
        <div class="grid">
            <img src="https://picsum.photos/300/200?1" style="border-radius:12px;width:100%;height:180px;object-fit:cover;">
            <img src="https://picsum.photos/300/200?2" style="border-radius:12px;width:100%;height:180px;object-fit:cover;">
            <img src="https://picsum.photos/300/200?3" style="border-radius:12px;width:100%;height:180px;object-fit:cover;">
            <img src="https://picsum.photos/300/200?4" style="border-radius:12px;width:100%;height:180px;object-fit:cover;">
        </div>
    `;
}

// ================= PRODUCTS =================
async function loadProducts() {
    try {
        const res = await fetch("http://localhost:5000/products");
        const products = await res.json();

        let html = "<h1>📦 Products</h1><div class='grid'>";

        if (products.length === 0) {
            html += "<p>No products found</p>";
        }

        products.forEach(p => {
            const imageUrl = (typeof p.image === "string" && p.image.startsWith("/"))
                ? `http://localhost:5000${p.image}`
                : p.image;

            html += `
                <div class="card">
                    <img src="${imageUrl}" width="200"
                         onerror="this.src='https://picsum.photos/200'">
                    <h3>${p.name}</h3>
                    <p>₹${p.price}</p>
                    <button onclick="addToCart('${p._id}')">🛒 Add to Cart</button>
                </div>
            `;
        });

        html += "</div>";

        document.getElementById("products").innerHTML = html;

    } catch (err) {
        console.log("Error:", err);
    }
}

// ================= ADD TO CART =================
async function addToCart(productId) {
    try {
        const res = await fetch("http://localhost:5000/cart", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ productId })
        });

        const data = await res.json();

        alert(data.message || "Added to cart");

        loadDashboard(); // update count

    } catch (err) {
        console.log(err);
    }
}

// ================= SALES =================
async function loadSales() {
    document.getElementById("sales").innerHTML = `
        <h1>💰 Sales</h1>
        <div class="card">Loading sales...</div>
    `;

    try {
        const res = await fetch("http://localhost:5000/sales-summary");
        const data = await res.json();

        if (!data?.success) {
            document.getElementById("sales").innerHTML = `
                <h1>💰 Sales</h1>
                <div class="card">Unable to load sales</div>
            `;
            return;
        }

        const recent = Array.isArray(data.recentOrders) ? data.recentOrders : [];
        const recentHtml = recent.length
            ? recent
                .map((o) => {
                    const when = o.createdAt ? new Date(o.createdAt).toLocaleString() : "";
                    const who = o.customerName ? ` (${o.customerName})` : "";
                    return `<div class="card">🧾 ₹${o.total} • ${o.itemsCount} items • ${when}${who}</div>`;
                })
                .join("")
            : `<div class="card">No orders yet</div>`;

        document.getElementById("sales").innerHTML = `
            <h1>💰 Sales</h1>
            <div class="grid">
                <div class="card">📦 Total Orders: ${data.totalOrders}</div>
                <div class="card">💵 Total Revenue: ₹${data.totalRevenue}</div>
            </div>
            <h2 style="margin-top:20px;">Recent Orders</h2>
            <div class="grid">
                ${recentHtml}
            </div>
        `;

    } catch (err) {
        console.log(err);
        document.getElementById("sales").innerHTML = `
            <h1>💰 Sales</h1>
            <div class="card">Error loading sales</div>
        `;
    }
}

// ================= TEAM =================
function loadTeam() {
    const members = [
        {
            emoji: "🧑‍💻",
            name: "Developer",
            role: "Backend & API",
            chips: ["Node.js", "Express", "MongoDB", "Security"],
            bullets: ["Cart + checkout APIs", "Orders & sales tracking", "Performance + DB design"]
        },
        {
            emoji: "🎨",
            name: "Designer",
            role: "UI/UX & Branding",
            chips: ["Layout", "Accessibility", "Prototyping", "UI Polish"],
            bullets: ["Dashboard & navigation", "Product card layout", "Consistent spacing + styling"]
        },
        {
            emoji: "🧪",
            name: "QA",
            role: "Testing & Reliability",
            chips: ["Test Cases", "Bug Reports", "Regression", "Release Checks"],
            bullets: ["Checkout flow testing", "API checks", "Release readiness"]
        }
    ];

    const memberHtml = members
        .map(
            (m) => `
            <div class="card team-card">
                <div class="team-header">
                    <div class="avatar">${m.emoji}</div>
                    <div>
                        <div class="team-name">${m.name}</div>
                        <div class="team-role">${m.role}</div>
                    </div>
                </div>
                <div class="chips">
                    ${m.chips.map((c) => `<span class="chip">${c}</span>`).join("")}
                </div>
                <div class="team-divider"></div>
                <ul class="team-bullets">
                    ${m.bullets.map((b) => `<li>${b}</li>`).join("")}
                </ul>
            </div>
        `
        )
        .join("");

    document.getElementById("team").innerHTML = `
        <div class="hero">
            <div class="hero-badge">TEAM</div>
            <div class="hero-title">👥 Meet the Team</div>
            <div class="hero-subtitle">Fast, clean, and reliable e-commerce experience</div>
            <div class="chips" style="margin-top:12px;">
                <span class="chip">Clean UI</span>
                <span class="chip">Reliable APIs</span>
                <span class="chip">Quick Delivery</span>
            </div>
        </div>

        <div class="grid" style="margin-top:16px;">
            <div class="card stat"><div><div class="label">Team Members</div><div class="value">${members.length}</div></div><div>👥</div></div>
            <div class="card stat"><div><div class="label">Focus</div><div class="value">Quality</div></div><div>✅</div></div>
            <div class="card stat"><div><div class="label">Workflow</div><div class="value">Daily</div></div><div>⚡</div></div>
            <div class="card stat"><div><div class="label">Support</div><div class="value">Active</div></div><div>💬</div></div>
        </div>

        <div class="section-title">Members</div>
        <div class="grid">
            ${memberHtml}
        </div>

        <div class="section-title">Team Features</div>
        <div class="grid">
            <div class="card">✅ Quick iterations with daily updates</div>
            <div class="card">✅ Code reviews for stability</div>
            <div class="card">✅ Customer-first UI/UX decisions</div>
            <div class="card">✅ Clean API + database design</div>
        </div>

        <div class="section-title">Values</div>
        <div class="grid">
            <div class="card">🎯 Simple, fast user experience</div>
            <div class="card">🔒 Safe and predictable backend</div>
            <div class="card">📦 Accurate product + order data</div>
            <div class="card">🧾 Clear sales reporting</div>
        </div>
    `;
}

// ================= EMAIL =================
function loadEmail() {
    document.getElementById("email").innerHTML = `
        <div class="hero">
            <div class="hero-badge">EMAIL</div>
            <div class="hero-title">📧 Inbox & Notifications</div>
            <div class="hero-subtitle">All important store updates appear here after checkout.</div>
            <div class="chips" style="margin-top:12px;">
                <span class="chip">Order Confirmations</span>
                <span class="chip">Shipping Updates</span>
                <span class="chip">Offers</span>
                <span class="chip">Support</span>
            </div>
        </div>

        <div class="section-title">What Will Appear Here</div>
        <div class="grid">
            <div class="card">🧾 <b>Order confirmation</b><div style="opacity:.75;font-weight:600;margin-top:6px;">After you click “Place Order”</div></div>
            <div class="card">📦 <b>Shipping & delivery</b><div style="opacity:.75;font-weight:600;margin-top:6px;">Tracking, delivery status</div></div>
            <div class="card">🏷️ <b>Deals & offers</b><div style="opacity:.75;font-weight:600;margin-top:6px;">Discounts, seasonal sales</div></div>
            <div class="card">💬 <b>Support messages</b><div style="opacity:.75;font-weight:600;margin-top:6px;">Help requests and replies</div></div>
        </div>

        <div class="section-title">Sample Messages</div>
        <div class="list">
            <div class="card">
                <div style="font-weight:900;">✅ Order Confirmed</div>
                <div style="opacity:.75;font-weight:600;margin-top:6px;">Thanks for your purchase. Your order is being prepared.</div>
            </div>
            <div class="card">
                <div style="font-weight:900;">🚚 Shipping Update</div>
                <div style="opacity:.75;font-weight:600;margin-top:6px;">Your package has been shipped. Tracking will appear here.</div>
            </div>
            <div class="card">
                <div style="font-weight:900;">🎁 New Offer Available</div>
                <div style="opacity:.75;font-weight:600;margin-top:6px;">Limited-time deals on electronics and accessories.</div>
            </div>
        </div>

        <div class="section-title">Tip</div>
        <div class="card">📨 Place an order in <b>Checkout</b> to start seeing real notifications.</div>
    `;
}

// ================= CHECKOUT =================
async function loadCheckout() {
    try {
        const res = await fetch("http://localhost:5000/cart");
        const cart = await res.json();

        let total = 0;
        let items = "";

        cart.forEach(item => {
            total += item.price;
            items += `<p>${item.name} - ₹${item.price}</p>`;
        });

        document.getElementById("checkout").innerHTML = `
            <h1>💳 Checkout</h1>
            ${items || "<p>No items</p>"}
            <h3>Total: ₹${total}</h3>

            <input id="name" placeholder="Name"><br><br>
            <input id="address" placeholder="Address"><br><br>

            <button onclick="placeOrder()">Place Order</button>
        `;

    } catch (err) {
        console.log(err);
    }
}

// ================= PLACE ORDER =================
async function placeOrder() {
    const name = document.getElementById("name")?.value;
    const address = document.getElementById("address")?.value;

    if (!name || !address) {
        alert("⚠️ Fill all details");
        return;
    }

    try {
        const res = await fetch("http://localhost:5000/buy", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ name, address })
        });

        const data = await res.json();

        alert(data.message + (data.total ? " 💰 ₹" + data.total : ""));

        loadDashboard();
        loadCheckout();

    } catch (err) {
        console.log(err);
    }
}
// ================= DEFAULT =================
loadDashboard();