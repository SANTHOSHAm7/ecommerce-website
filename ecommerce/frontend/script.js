const BACKEND_PORT = 5000;

function getBackendCandidates() {
    const host = window.location.hostname;
    const candidates = [];

    if (host && host !== "localhost" && host !== "127.0.0.1") {
        candidates.push(`http://${host}:${BACKEND_PORT}`);
    }
    candidates.push(`http://localhost:${BACKEND_PORT}`);
    candidates.push(`http://127.0.0.1:${BACKEND_PORT}`);

    return candidates;
}

let backendBaseUrl = getBackendCandidates()[0];

function apiUrl(path) {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    return `${backendBaseUrl}${normalizedPath}`;
}

async function apiFetch(path, options) {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const candidates = getBackendCandidates();

    let lastErr;
    for (const base of candidates) {
        try {
            const res = await fetch(`${base}${normalizedPath}`, options);
            backendBaseUrl = base; // cache the one that responded
            return res;
        } catch (err) {
            lastErr = err;
        }
    }

    throw lastErr || new Error("Backend not reachable");
}

async function apiJson(path, options) {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const candidates = getBackendCandidates();

    let lastInvalid;
    let lastErr;

    for (const base of candidates) {
        try {
            const res = await fetch(`${base}${normalizedPath}`, options);
            const text = await res.text();

            try {
                const data = text ? JSON.parse(text) : null;
                backendBaseUrl = base; // cache the one that returns JSON
                return { ok: res.ok, status: res.status, data };
            } catch {
                lastInvalid = { base, status: res.status, body: text };
            }
        } catch (err) {
            lastErr = err;
        }
    }

    if (lastInvalid) {
        return {
            ok: false,
            status: lastInvalid.status || 0,
            data: {
                success: false,
                message: `Invalid JSON from backend (${lastInvalid.base})`,
                raw: lastInvalid.body
            }
        };
    }

    throw lastErr || new Error("Backend not reachable");
}

async function readJsonFromResponse(res) {
    const text = await res.text();
    try {
        return text ? JSON.parse(text) : null;
    } catch {
        return null;
    }
}

function normalizeImageUrl(imagePath) {
    if (typeof imagePath === "string" && imagePath.startsWith("/")) {
        // encodeURI keeps existing % escapes and encodes spaces
        return `${backendBaseUrl}${encodeURI(imagePath)}`;
    }
    return imagePath;
}

function placeholderUrlFromName(name) {
    const safe = String(name ?? "Product");
    return `${backendBaseUrl}/placeholder/${encodeURIComponent(safe)}`;
}

function onlineImageUrlFromName(name) {
    const safe = String(name ?? "product");
    return `https://picsum.photos/seed/${encodeURIComponent(safe)}/900/600`;
}

function onlineFallbackUrlFromName(name) {
    const safe = String(name ?? "product");
    return `https://picsum.photos/seed/${encodeURIComponent(`${safe}-fallback`)}/900/600`;
}

function getDisplayImageUrl(productLike) {
    const name = productLike?.name ?? "Product";
    const raw = productLike?.image;

    // Hybrid:
    // - Use local folder images when product.image is /images/...
    // - Use explicit online image when product.image is https://...
    // - For placeholders (/placeholder/...) or missing image, show an online image
    if (typeof raw === "string" && raw.trim()) {
        const trimmed = raw.trim();
        if (/^https?:\/\//i.test(trimmed)) return trimmed;
        if (trimmed.startsWith("/images/")) return normalizeImageUrl(trimmed);
        if (trimmed.startsWith("/placeholder/")) return onlineImageUrlFromName(name);
        if (trimmed.startsWith("/")) return normalizeImageUrl(trimmed);
        return trimmed;
    }

    return onlineImageUrlFromName(name);
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

const productsPageState = {
    all: [],
    query: "",
    minPrice: "",
    maxPrice: "",
    sort: "featured"
};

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
    if (id === "cart") loadCart();
    if (id === "sales") loadSales();
    if (id === "team") loadTeam();
    if (id === "email") loadEmail();
    if (id === "checkout") loadCheckout();
}

function isSectionActive(id) {
    const el = document.getElementById(id);
    return Boolean(el && el.classList.contains("active"));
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
                    ✅ Open <b><a href="${apiUrl("/add-sample")}" target="_blank" rel="noopener noreferrer">${apiUrl("/add-sample")}</a></b>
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

        const [cartWrap, productsWrap, salesWrap] = await Promise.all([
            apiJson("/cart"),
            apiJson("/products"),
            apiJson("/sales-summary")
        ]);

        const cart = cartWrap.data;
        const products = productsWrap.data;
        const sales = salesWrap.data;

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
                        const imageUrl = getDisplayImageUrl(p);
                        return `
                            <div class="thumb card">
                                <img src="${imageUrl}" alt="${escapeHtml(p.name)}" onerror="this.onerror=null;this.src='${placeholderUrlFromName(p.name)}'" />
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
        const { ok, data } = await apiJson("/products");

        if (!ok) {
            productsPageState.all = [];
            document.getElementById("products").innerHTML = `
                <h1>📦 Products</h1>
                <div class="card">Unable to load products from backend.</div>
                <div class="card" style="text-align:left;">${escapeHtml(data?.message || "Unknown error")}</div>
            `;
            return;
        }

        const products = data;
        productsPageState.all = Array.isArray(products) ? products : [];

        document.getElementById("products").innerHTML = `
            <div class="products-header">
                <div>
                    <h1 class="page-title">📦 Products</h1>
                    <div class="page-subtitle" id="products-count"></div>
                </div>
            </div>

            <div class="card products-add-card">
                <div class="products-add-title">➕ Add Product</div>
                <div class="toolbar-row">
                    <input id="add-name" placeholder="Product name" autocomplete="off" />
                    <input id="add-price" type="number" inputmode="numeric" min="0" placeholder="Price ₹" />
                    <input id="add-image" placeholder="Image URL (https://...) (optional)" autocomplete="off" />
                    <select id="add-local-image" aria-label="Local image file">
                        <option value="">Local image (optional)</option>
                    </select>
                    <button id="add-product-btn" type="button">Add</button>
                </div>
                <div class="products-add-actions">
                    <button id="load-sample-btn" type="button">Load Sample Products</button>
                </div>
                <div class="products-add-hint">Tip: choose a local image OR paste an online Image URL. If empty, it will show an online image automatically.</div>
            </div>

            <div class="card products-toolbar">
                <div class="toolbar-row">
                    <input id="products-search" type="search" placeholder="Search products" autocomplete="off" />
                    <input id="products-min" type="number" inputmode="numeric" min="0" placeholder="Min ₹" />
                    <input id="products-max" type="number" inputmode="numeric" min="0" placeholder="Max ₹" />
                    <select id="products-sort" aria-label="Sort products">
                        <option value="featured">Sort: Featured</option>
                        <option value="price-asc">Price: Low to High</option>
                        <option value="price-desc">Price: High to Low</option>
                        <option value="name-asc">Name: A to Z</option>
                        <option value="name-desc">Name: Z to A</option>
                    </select>
                    <button id="products-clear" type="button">Clear</button>
                </div>
            </div>

            <div class="grid" id="products-grid"></div>
        `;

        const searchEl = document.getElementById("products-search");
        const minEl = document.getElementById("products-min");
        const maxEl = document.getElementById("products-max");
        const sortEl = document.getElementById("products-sort");
        const clearEl = document.getElementById("products-clear");

        const addNameEl = document.getElementById("add-name");
        const addPriceEl = document.getElementById("add-price");
        const addImageEl = document.getElementById("add-image");
        const addLocalEl = document.getElementById("add-local-image");
        const addBtnEl = document.getElementById("add-product-btn");
        const loadSampleEl = document.getElementById("load-sample-btn");

        // Populate local image dropdown (from backend IMGES) if endpoint is available.
        try {
            const imgWrap = await apiJson("/image-files");
            const files = imgWrap?.data?.files;
            if (addLocalEl && Array.isArray(files)) {
                addLocalEl.innerHTML = `
                    <option value="">Local image (optional)</option>
                    ${files
                        .map((f) => `<option value="${escapeHtml(f)}">${escapeHtml(f)}</option>`)
                        .join("")}
                `;
            }
        } catch (err) {
            // ignore
        }

        if (searchEl) searchEl.value = productsPageState.query;
        if (minEl) minEl.value = productsPageState.minPrice;
        if (maxEl) maxEl.value = productsPageState.maxPrice;
        if (sortEl) sortEl.value = productsPageState.sort;

        const applyAndRender = () => renderProductsGrid();

        searchEl?.addEventListener("input", (e) => {
            productsPageState.query = e.target?.value ?? "";
            applyAndRender();
        });
        minEl?.addEventListener("input", (e) => {
            productsPageState.minPrice = e.target?.value ?? "";
            applyAndRender();
        });
        maxEl?.addEventListener("input", (e) => {
            productsPageState.maxPrice = e.target?.value ?? "";
            applyAndRender();
        });
        sortEl?.addEventListener("change", (e) => {
            productsPageState.sort = e.target?.value ?? "featured";
            applyAndRender();
        });
        clearEl?.addEventListener("click", () => {
            productsPageState.query = "";
            productsPageState.minPrice = "";
            productsPageState.maxPrice = "";
            productsPageState.sort = "featured";
            if (searchEl) searchEl.value = "";
            if (minEl) minEl.value = "";
            if (maxEl) maxEl.value = "";
            if (sortEl) sortEl.value = "featured";
            applyAndRender();
        });

        async function refreshProductsFromApi() {
            const wrap = await apiJson("/products");
            const list = wrap.data;
            productsPageState.all = Array.isArray(list) ? list : [];
            renderProductsGrid();
        }

        addBtnEl?.addEventListener("click", async () => {
            const name = String(addNameEl?.value ?? "").trim();
            const price = Number(addPriceEl?.value);
            const imageRaw = String(addImageEl?.value ?? "").trim();
            const localFile = String(addLocalEl?.value ?? "").trim();

            if (!name) {
                alert("Enter product name");
                return;
            }
            if (!Number.isFinite(price) || price < 0) {
                alert("Enter a valid price");
                return;
            }

            // Store preference in DB: online URL > local file > placeholder
            // (UI will convert placeholder to online image automatically)
            const image = imageRaw
                ? imageRaw
                : localFile
                    ? `/images/${localFile}`
                    : `/placeholder/${encodeURIComponent(name)}`;

            try {
                const addRes = await apiFetch("/add-product", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name, price, image })
                });

                const resp = await readJsonFromResponse(addRes);
                if (!addRes.ok || !resp?.success) {
                    alert(resp?.message || "Unable to add product");
                    return;
                }

                if (addNameEl) addNameEl.value = "";
                if (addPriceEl) addPriceEl.value = "";
                if (addImageEl) addImageEl.value = "";
                if (addLocalEl) addLocalEl.value = "";

                await refreshProductsFromApi();
            } catch (err) {
                console.log(err);
                alert("Error adding product");
            }
        });

        loadSampleEl?.addEventListener("click", async () => {
            try {
                loadSampleEl.disabled = true;
                loadSampleEl.textContent = "Loading...";
                // Mixed sample includes your local IMGES + fallback placeholders.
                // UI will show online images for placeholder products.
                await apiFetch("/add-sample");
                await refreshProductsFromApi();
            } catch (err) {
                console.log(err);
                alert("Unable to load sample products");
            } finally {
                loadSampleEl.disabled = false;
                loadSampleEl.textContent = "Load Sample Products";
            }
        });

        renderProductsGrid();

    } catch (err) {
        console.log("Error:", err);
    }
}

function getFilteredSortedProducts() {
    const all = Array.isArray(productsPageState.all) ? productsPageState.all : [];
    const query = String(productsPageState.query || "").trim().toLowerCase();

    const minRaw = String(productsPageState.minPrice ?? "").trim();
    const maxRaw = String(productsPageState.maxPrice ?? "").trim();

    const hasMin = minRaw.length > 0 && Number.isFinite(Number(minRaw));
    const hasMax = maxRaw.length > 0 && Number.isFinite(Number(maxRaw));

    const minPrice = hasMin ? Number(minRaw) : null;
    const maxPrice = hasMax ? Number(maxRaw) : null;

    let items = all.filter((p) => {
        const name = String(p?.name ?? "");
        const price = Number(p?.price);

        if (query && !name.toLowerCase().includes(query)) return false;
        if (hasMin && Number.isFinite(price) && price < minPrice) return false;
        if (hasMax && Number.isFinite(price) && price > maxPrice) return false;
        return true;
    });

    const sort = productsPageState.sort;
    if (sort === "price-asc") {
        items = items.slice().sort((a, b) => (Number(a?.price) || 0) - (Number(b?.price) || 0));
    } else if (sort === "price-desc") {
        items = items.slice().sort((a, b) => (Number(b?.price) || 0) - (Number(a?.price) || 0));
    } else if (sort === "name-asc") {
        items = items.slice().sort((a, b) => String(a?.name || "").localeCompare(String(b?.name || "")));
    } else if (sort === "name-desc") {
        items = items.slice().sort((a, b) => String(b?.name || "").localeCompare(String(a?.name || "")));
    }

    return items;
}

function renderProductsGrid() {
    const gridEl = document.getElementById("products-grid");
    const countEl = document.getElementById("products-count");
    if (!gridEl || !countEl) return;

    const allCount = Array.isArray(productsPageState.all) ? productsPageState.all.length : 0;
    const items = getFilteredSortedProducts();

    const showing = items.length;
    const queryActive = String(productsPageState.query || "").trim().length > 0;
    const priceActive = String(productsPageState.minPrice || "").trim().length > 0 || String(productsPageState.maxPrice || "").trim().length > 0;

    countEl.textContent = queryActive || priceActive
        ? `Showing ${showing} of ${allCount} products`
        : `${showing} products`;

    if (showing === 0) {
        gridEl.innerHTML = `<div class="card">No matching products found</div>`;
        return;
    }

    gridEl.innerHTML = items
        .map((p) => {
            const imageUrl = getDisplayImageUrl(p);
            const safeName = escapeHtml(p?.name);
            const price = Number(p?.price) || 0;
            const id = String(p?._id ?? "");
            const fallback = placeholderUrlFromName(p?.name);

            return `
                <div class="card">
                    <img src="${imageUrl}" alt="${safeName}" onerror="this.onerror=null;this.src='${fallback}'">
                    <h3>${safeName}</h3>
                    <p>₹${price}</p>
                    <button onclick="addToCart('${id}')">🛒 Add to Cart</button>
                </div>
            `;
        })
        .join("");
}

// ================= ADD TO CART =================
async function addToCart(productId) {
    try {
        const res = await apiFetch("/cart", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ productId })
        });

        const data = (await readJsonFromResponse(res)) || { message: "Added to cart" };

        alert(data.message || "Added to cart");

        loadDashboard(); // update count
        if (isSectionActive("cart")) loadCart();

    } catch (err) {
        console.log(err);
    }
}

// ================= CART =================
async function loadCart() {
    document.getElementById("cart").innerHTML = `
        <h1>🛒 Cart</h1>
        <div class="card">Loading cart...</div>
    `;

    try {
        const wrap = await apiJson("/cart");
        const cart = wrap.data;

        const items = Array.isArray(cart) ? cart : [];
        const total = items.reduce((sum, item) => sum + (Number(item.price) || 0), 0);

        const itemsHtml = items.length
            ? items
                .map((item) => {
                    const imageUrl = getDisplayImageUrl(item);
                    const safeName = escapeHtml(item.name);
                    const price = Number(item.price) || 0;
                    const id = String(item._id ?? "");
                    const fallback = placeholderUrlFromName(item.name);

                    return `
                        <div class="card cart-item">
                            <img src="${imageUrl}" alt="${safeName}" onerror="this.onerror=null;this.src='${fallback}'">
                            <h3>${safeName}</h3>
                            <p>₹${price}</p>
                            <button onclick="removeFromCart('${id}')">Remove</button>
                        </div>
                    `;
                })
                .join("")
            : `<div class="card">Your cart is empty</div>`;

        document.getElementById("cart").innerHTML = `
            <div class="products-header">
                <div>
                    <h1 class="page-title">🛒 Cart</h1>
                    <div class="page-subtitle">${items.length} items • Total: ₹${total}</div>
                </div>
                <div>
                    <button onclick="showSection('checkout')">Go to Checkout</button>
                </div>
            </div>
            <div class="grid">
                ${itemsHtml}
            </div>
        `;
    } catch (err) {
        console.log(err);
        document.getElementById("cart").innerHTML = `
            <h1>🛒 Cart</h1>
            <div class="card">Error loading cart</div>
        `;
    }
}

async function removeFromCart(cartItemId) {
    try {
        const res = await apiFetch(`/cart/${cartItemId}`, { method: "DELETE" });
        const data = (await readJsonFromResponse(res)) || { message: "Removed" };
        alert(data?.message || "Removed");
        loadDashboard();
        if (isSectionActive("cart")) loadCart();
        if (isSectionActive("checkout")) loadCheckout();
    } catch (err) {
        console.log(err);
        alert("Error removing item");
    }
}

// ================= SALES =================
async function loadSales() {
    document.getElementById("sales").innerHTML = `
        <h1>💰 Sales</h1>
        <div class="card">Loading sales...</div>
    `;

    try {
        const wrap = await apiJson("/sales-summary");
        const data = wrap.data;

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
        const wrap = await apiJson("/cart");
        const cart = wrap.data;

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
        const res = await apiFetch("/buy", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ name, address })
        });

        const data = (await readJsonFromResponse(res)) || { message: "Order placed" };

        alert(data.message + (data.total ? " 💰 ₹" + data.total : ""));

        loadDashboard();
        loadCheckout();
        if (isSectionActive("cart")) loadCart();

    } catch (err) {
        console.log(err);
    }
}
// ================= DEFAULT =================
loadDashboard();