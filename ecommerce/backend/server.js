const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());

// Serve local images from backend/IMGES at http://localhost:5000/images/<file>
app.use("/images", express.static(path.join(__dirname, "IMGES")));

// List local images available in backend/IMGES
app.get("/image-files", (req, res) => {
    try {
        const imagesDir = path.join(__dirname, "IMGES");
        const allowedExtensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

        const files = fs.existsSync(imagesDir)
            ? fs
                .readdirSync(imagesDir)
                .filter((fileName) => allowedExtensions.has(path.extname(fileName).toLowerCase()))
            : [];

        res.json({ success: true, files });
    } catch (err) {
        res.status(500).json({ success: false, message: "Error reading image files" });
    }
});

/* ================= DATABASE ================= */

mongoose.connect("mongodb://127.0.0.1:27017/ecommerce")
.then(() => console.log("✅ MongoDB Connected"))
.catch(err => console.log("❌ DB Error:", err));

/* ================= SCHEMAS ================= */

// Products
const productSchema = new mongoose.Schema({
    name: String,
    price: Number,
    image: String
});
const Product = mongoose.model("Product", productSchema);

// Cart
const cartSchema = new mongoose.Schema({
    productId: String,
    name: String,
    price: Number,
    image: String
});
const Cart = mongoose.model("Cart", cartSchema);

// Orders (for Sales)
const orderItemSchema = new mongoose.Schema(
    {
        productId: String,
        name: String,
        price: Number,
        image: String
    },
    { _id: false }
);

const orderSchema = new mongoose.Schema(
    {
        customerName: String,
        customerAddress: String,
        items: [orderItemSchema],
        total: Number
    },
    { timestamps: true }
);

const Order = mongoose.model("Order", orderSchema);

/* ================= ROUTES ================= */

// 🏠 Test
app.get("/", (req, res) => {
    res.send("🚀 Backend is working");
});

// 🖼️ Generated placeholder image that always matches a product name
// Example: /placeholder/Laptop
app.get("/placeholder/:text", (req, res) => {
        const raw = typeof req.params.text === "string" ? req.params.text : "";

        // keep it safe + readable (prevents SVG injection and very long strings)
        const cleaned = raw
                .replace(/[\r\n\t]+/g, " ")
                .replace(/[^a-zA-Z0-9 .,_'&()\-]+/g, " ")
                .replace(/\s+/g, " ")
                .trim()
                .slice(0, 48);

        const text = cleaned || "Product";
        const escapeXml = (s) => s
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/\"/g, "&quot;")
                .replace(/'/g, "&apos;");

        const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">
    <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#4f46e5" stop-opacity="0.95" />
            <stop offset="55%" stop-color="#9333ea" stop-opacity="0.92" />
            <stop offset="100%" stop-color="#ec4899" stop-opacity="0.90" />
        </linearGradient>
        <linearGradient id="shine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.0" />
            <stop offset="50%" stop-color="#ffffff" stop-opacity="0.22" />
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0.0" />
        </linearGradient>
        <filter id="soft" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="18" stdDeviation="18" flood-color="#000" flood-opacity="0.22" />
        </filter>
    </defs>
    <rect width="900" height="600" rx="42" fill="url(#bg)" />
    <g opacity="0.85">
        <path d="M-40 120 C 180 30, 260 220, 520 120 S 880 210, 980 120" stroke="#fff" stroke-opacity="0.22" stroke-width="28" fill="none" />
        <path d="M-60 430 C 160 340, 280 520, 540 420 S 900 510, 980 420" stroke="#fff" stroke-opacity="0.16" stroke-width="34" fill="none" />
    </g>
    <rect x="90" y="150" width="720" height="300" rx="26" fill="#0b1020" fill-opacity="0.20" filter="url(#soft)" />
    <rect x="90" y="150" width="720" height="300" rx="26" fill="url(#shine)" opacity="0.8" />
    <text x="450" y="305" text-anchor="middle" dominant-baseline="middle"
                font-family="Segoe UI, Arial, sans-serif" font-size="56" font-weight="800" fill="#ffffff">${escapeXml(text)}</text>
    <text x="450" y="368" text-anchor="middle" dominant-baseline="middle"
                font-family="Segoe UI, Arial, sans-serif" font-size="24" font-weight="700" fill="#ffffff" opacity="0.9">E-Commerce Product</text>
</svg>`;

        res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
        res.setHeader("Cache-Control", "public, max-age=86400");
        res.send(svg);
});

/* ================= PRODUCTS ================= */

// GET products
app.get("/products", async (req, res) => {
    try {
        const products = await Product.find();
        res.json(products);
    } catch (err) {
        res.status(500).json({ success: false, message: "Error fetching products" });
    }
});

// UPDATE product (name/price/image)
app.patch("/products/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { name, price, image } = req.body || {};

        const update = {};
        if (typeof name === "string") update.name = name;
        if (typeof price === "number" && Number.isFinite(price)) update.price = price;
        if (typeof image === "string") update.image = image;

        if (Object.keys(update).length === 0) {
            return res.status(400).json({ success: false, message: "No valid fields to update" });
        }

        const updated = await Product.findByIdAndUpdate(id, update, {
            new: true
        });

        if (!updated) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }

        res.json({ success: true, product: updated });
    } catch (err) {
        res.status(500).json({ success: false, message: "Error updating product" });
    }
});

// ADD product
app.post("/add-product", async (req, res) => {
    try {
        const newProduct = new Product(req.body);
        await newProduct.save();
        res.json({ success: true, product: newProduct });
    } catch (err) {
        res.status(500).json({ success: false, message: "Error adding product" });
    }
});

// SAMPLE DATA
app.get("/add-sample", async (req, res) => {
    try {
        await Product.deleteMany({});
        await Cart.deleteMany({}); // clear cart also

        const mode = String(req.query.mode || "").trim().toLowerCase();
        const localOnly = mode === "local" || mode === "local-only" || mode === "images-only";
        const onlineOnly = mode === "online" || mode === "online-only";

        const imagesDir = path.join(__dirname, "IMGES");
        const allowedExtensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

        const localImageFiles = fs.existsSync(imagesDir)
            ? fs.readdirSync(imagesDir).filter((fileName) => allowedExtensions.has(path.extname(fileName).toLowerCase()))
            : [];

        const localImageProducts = localImageFiles.map((fileName, index) => {
            const baseName = path.parse(fileName).name;
            const prettyName = baseName
                .replace(/[_-]+/g, " ")
                .replace(/\s+/g, " ")
                .trim()
                .replace(/\b\w/g, (c) => c.toUpperCase());

            return {
                name: prettyName || `Product ${index + 1}`,
                price: 999 + index * 250,
                image: `/images/${fileName}`
            };
        });

        const localNames = new Set(
            localImageProducts
                .map((p) => (typeof p.name === "string" ? p.name.trim().toLowerCase() : ""))
                .filter(Boolean)
        );

        const placeholder = (name) => `/placeholder/${encodeURIComponent(name)}`;
        const onlineImage = (seed) => `https://picsum.photos/seed/${encodeURIComponent(String(seed || "product"))}/900/600`;

        const fallbackCatalog = [
            // Electronics
            { name: "Laptop", price: 55000, seed: "laptop" },
            { name: "Gaming Laptop", price: 79999, seed: "gaming-laptop" },
            { name: "Tablet", price: 22999, seed: "tablet" },
            { name: "Smartphone", price: 19999, seed: "smartphone" },
            { name: "Noise Cancelling Headphones", price: 5999, seed: "nc-headphones" },
            { name: "Bluetooth Earbuds", price: 2499, seed: "earbuds" },
            { name: "Wireless Mouse", price: 799, seed: "mouse" },
            { name: "Mechanical Keyboard", price: 2499, seed: "keyboard" },
            { name: "Gaming Mouse", price: 1799, seed: "gaming-mouse" },
            { name: "Mouse Pad", price: 299, seed: "mouse-pad" },
            { name: "USB Hub", price: 699, seed: "usb-hub" },
            { name: "USB C Cable", price: 299, seed: "usb-c-cable" },
            { name: "HDMI Cable", price: 399, seed: "hdmi-cable" },
            { name: "Wireless Charging Pad", price: 1199, seed: "wireless-charger" },
            { name: "Fast Charger (65W)", price: 1499, seed: "fast-charger" },
            { name: "Power Bank", price: 1299, seed: "power-bank" },
            { name: "External SSD 1TB", price: 6999, seed: "ssd-1tb" },
            { name: "External Hard Drive 2TB", price: 5899, seed: "hdd-2tb" },
            { name: "WiFi Router", price: 2499, seed: "wifi-router" },
            { name: "Range Extender", price: 1899, seed: "range-extender" },
            { name: "Webcam", price: 1999, seed: "webcam" },
            { name: "Microphone", price: 2499, seed: "microphone" },
            { name: "Bluetooth Speaker", price: 1799, seed: "speaker" },
            { name: "Soundbar", price: 7999, seed: "soundbar" },
            { name: "Smart Watch", price: 3499, seed: "smart-watch" },
            { name: "Fitness Band", price: 1999, seed: "fitness-band" },
            { name: "Smart TV 43 inch", price: 25999, seed: "smart-tv" },
            { name: "Gaming Monitor", price: 15999, seed: "gaming-monitor" },
            { name: "Portable Projector", price: 14999, seed: "projector" },
            { name: "VR Headset", price: 23999, seed: "vr-headset" },
            { name: "Game Console", price: 39999, seed: "console" },
            { name: "Game Controller", price: 3499, seed: "controller" },
            { name: "Laptop Stand", price: 999, seed: "laptop-stand" },
            { name: "Desk Mat", price: 699, seed: "desk-mat" },
            { name: "Smart Bulb", price: 499, seed: "smart-bulb" },
            { name: "Smart Plug", price: 599, seed: "smart-plug" },
            { name: "Security Camera", price: 2499, seed: "security-camera" },

            // Fashion
            { name: "T Shirt", price: 799, seed: "tshirt" },
            { name: "Hoodie", price: 1499, seed: "hoodie" },
            { name: "Jeans", price: 1799, seed: "jeans" },
            { name: "Jacket", price: 2499, seed: "jacket" },
            { name: "Shoes", price: 5000, seed: "shoes" },
            { name: "Running Shoes", price: 5499, seed: "running-shoes" },
            { name: "Sneakers", price: 3999, seed: "sneakers" },
            { name: "Backpack", price: 1499, seed: "backpack" },
            { name: "Handbag", price: 1999, seed: "handbag" },
            { name: "Wallet", price: 799, seed: "wallet" },
            { name: "Belt", price: 599, seed: "belt" },
            { name: "Sunglasses", price: 999, seed: "sunglasses" },
            { name: "Wrist Watch", price: 3999, seed: "wrist-watch" },
            { name: "Cap", price: 399, seed: "cap" },
            { name: "Perfume", price: 1499, seed: "perfume" },
            { name: "Skincare Kit", price: 1299, seed: "skincare" },

            // Home & Kitchen
            { name: "Water Bottle", price: 399, seed: "water-bottle" },
            { name: "Desk Lamp", price: 899, seed: "desk-lamp" },
            { name: "Office Chair", price: 8999, seed: "office-chair" },
            { name: "Coffee Maker", price: 3499, seed: "coffee-maker" },
            { name: "Electric Kettle", price: 1699, seed: "kettle" },
            { name: "Air Fryer", price: 5999, seed: "air-fryer" },
            { name: "Cookware Set", price: 2999, seed: "cookware" },
            { name: "Dinner Set", price: 1999, seed: "dinner-set" },
            { name: "Knife Set", price: 1299, seed: "knife-set" },
            { name: "Toaster", price: 1499, seed: "toaster" },
            { name: "Mixer Grinder", price: 3799, seed: "mixer" },
            { name: "Blender", price: 2499, seed: "blender" },
            { name: "Vacuum Cleaner", price: 7999, seed: "vacuum" },
            { name: "Air Purifier", price: 9999, seed: "air-purifier" },
            { name: "Humidifier", price: 2999, seed: "humidifier" },
            { name: "Bedsheet Set", price: 1599, seed: "bedsheet" },
            { name: "Pillow Set", price: 999, seed: "pillow" },
            { name: "Curtains", price: 1299, seed: "curtains" },
            { name: "Wall Clock", price: 799, seed: "wall-clock" },
            { name: "Photo Frame", price: 499, seed: "photo-frame" },
            { name: "Indoor Plant", price: 699, seed: "plant" },

            // Sports & Outdoors
            { name: "Yoga Mat", price: 799, seed: "yoga-mat" },
            { name: "Dumbbell Set", price: 2499, seed: "dumbbells" },
            { name: "Resistance Bands", price: 599, seed: "bands" },
            { name: "Football", price: 699, seed: "football" },
            { name: "Cricket Bat", price: 1299, seed: "cricket-bat" },
            { name: "Badminton Racket", price: 999, seed: "badminton" },
            { name: "Sports Bottle", price: 349, seed: "sports-bottle" },
            { name: "Travel Duffel Bag", price: 1999, seed: "duffel" },

            // Stationery / Office
            { name: "Notebook", price: 199, seed: "notebook" },
            { name: "Pen Set", price: 149, seed: "pen-set" },
            { name: "Sticky Notes", price: 99, seed: "sticky-notes" },
            { name: "Desk Organizer", price: 499, seed: "desk-organizer" },
            { name: "Calendar", price: 299, seed: "calendar" },

            // Accessories
            { name: "Phone Case", price: 499, seed: "phone-case" },
            { name: "Screen Protector", price: 199, seed: "screen-protector" },
            { name: "Car Charger", price: 599, seed: "car-charger" },
            { name: "Tripod Stand", price: 899, seed: "tripod" },
            { name: "Bluetooth Tracker", price: 999, seed: "bluetooth-tracker" },
            { name: "Laptop Sleeve", price: 899, seed: "laptop-sleeve" },
            { name: "Cable Organizer", price: 199, seed: "cable-organizer" },
            { name: "Power Strip", price: 699, seed: "power-strip" },
            { name: "Extension Cord", price: 399, seed: "extension-cord" },

            // Books
            { name: "JavaScript Basics Book", price: 499, seed: "js-book" },
            { name: "Python for Beginners Book", price: 599, seed: "python-book" },
            { name: "Data Structures Book", price: 699, seed: "ds-book" },
            { name: "Self Help Book", price: 399, seed: "selfhelp-book" },
            { name: "Notebook Planner", price: 299, seed: "planner" },

            // Toys & Kids
            { name: "Building Blocks", price: 799, seed: "blocks" },
            { name: "Remote Control Car", price: 1299, seed: "rc-car" },
            { name: "Puzzle Game", price: 399, seed: "puzzle" },
            { name: "Board Game", price: 999, seed: "board-game" },
            { name: "Teddy Bear", price: 699, seed: "teddy" },

            // Grocery & Daily Needs
            { name: "Basmati Rice 5kg", price: 699, seed: "rice" },
            { name: "Cooking Oil 1L", price: 159, seed: "oil" },
            { name: "Tea Powder 500g", price: 249, seed: "tea" },
            { name: "Coffee Powder 200g", price: 299, seed: "coffee" },
            { name: "Sugar 1kg", price: 79, seed: "sugar" },
            { name: "Salt 1kg", price: 29, seed: "salt" },
            { name: "Mixed Spices Pack", price: 199, seed: "spices" },

            // Beauty & Personal Care
            { name: "Shampoo", price: 249, seed: "shampoo" },
            { name: "Conditioner", price: 259, seed: "conditioner" },
            { name: "Face Wash", price: 199, seed: "face-wash" },
            { name: "Body Lotion", price: 299, seed: "lotion" },
            { name: "Hair Dryer", price: 1999, seed: "hair-dryer" },
            { name: "Trimmer", price: 1499, seed: "trimmer" },

            // Appliances
            { name: "Ceiling Fan", price: 2499, seed: "fan" },
            { name: "Room Heater", price: 2999, seed: "heater" },
            { name: "Iron Box", price: 1199, seed: "iron" },
            { name: "Induction Cooktop", price: 2499, seed: "induction" },
            { name: "Refrigerator 190L", price: 18999, seed: "refrigerator" },
            { name: "Washing Machine 7kg", price: 23999, seed: "washing-machine" },
            { name: "Microwave Oven", price: 8999, seed: "microwave" },

            // Furniture & Decor
            { name: "Study Table", price: 5999, seed: "study-table" },
            { name: "Bookshelf", price: 4999, seed: "bookshelf" },
            { name: "Sofa Cushion", price: 499, seed: "cushion" },
            { name: "Floor Mat", price: 799, seed: "floor-mat" },
            { name: "Table Clock", price: 699, seed: "table-clock" },
            { name: "Decor Vase", price: 899, seed: "vase" },
            { name: "LED Strip Lights", price: 799, seed: "led-strip" },
            { name: "Wall Poster", price: 299, seed: "poster" }
        ];

        const fallbackProducts = fallbackCatalog.map((p) => ({
            name: p.name,
            price: p.price,
            image: onlineOnly ? onlineImage(p.seed || p.name) : placeholder(p.name)
        }));

        const seenNames = new Set(localNames);
        const dedupedFallbackProducts = [];
        for (const p of fallbackProducts) {
            const key = (p.name || "").trim().toLowerCase();
            if (!key || seenNames.has(key)) continue;
            seenNames.add(key);
            dedupedFallbackProducts.push(p);
        }

        const productsToInsert = onlineOnly
            ? [...dedupedFallbackProducts]
            : localOnly
                ? [...localImageProducts]
                : [...localImageProducts, ...dedupedFallbackProducts];
        await Product.insertMany(productsToInsert);

        res.json({
            success: true,
            message: localOnly
                ? "✅ Sample products added (local images only)"
                : onlineOnly
                    ? "✅ Sample products added (online images only)"
                : "✅ Sample products added",
            localImagesAdded: localImageProducts.length,
            mode: onlineOnly ? "online-only" : localOnly ? "local-only" : "mixed"
        });

    } catch (err) {
        res.status(500).json({ success: false, message: "Error adding sample data" });
    }
});

/* ================= CART ================= */

// ➕ ADD TO CART
app.post("/cart", async (req, res) => {
    try {
        const { productId } = req.body;

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }

        const item = new Cart({
            productId: product._id,
            name: product.name,
            price: product.price,
            image: product.image
        });

        await item.save();

        res.json({ success: true, message: "🛒 Added to cart" });

    } catch (err) {
        res.status(500).json({ success: false, message: "Error adding to cart" });
    }
});

// 📥 GET CART
app.get("/cart", async (req, res) => {
    try {
        const items = await Cart.find();
        res.json(items);
    } catch (err) {
        res.status(500).json({ success: false, message: "Error fetching cart" });
    }
});

// ❌ REMOVE ITEM
app.delete("/cart/:id", async (req, res) => {
    try {
        await Cart.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: "Item removed" });
    } catch (err) {
        res.status(500).json({ success: false, message: "Error removing item" });
    }
});

/* ================= BUY ================= */

// 💳 CHECKOUT
app.post("/buy", async (req, res) => {
    try {
        const { name, address } = req.body || {};
        const items = await Cart.find();

        if (items.length === 0) {
            return res.json({
                success: false,
                message: "🛒 Cart is empty"
            });
        }

        let total = 0;
        items.forEach(i => total += i.price);

        console.log("🛒 Order:", items);

        await Order.create({
            customerName: name || "",
            customerAddress: address || "",
            items: items.map((i) => ({
                productId: i.productId,
                name: i.name,
                price: i.price,
                image: i.image
            })),
            total
        });

        await Cart.deleteMany(); // clear cart

        res.json({
            success: true,
            message: "🎉 Order placed successfully",
            total: total
        });

    } catch (err) {
        res.status(500).json({ success: false, message: "Error during checkout" });
    }
});

/* ================= SALES ================= */

// 📈 Sales summary
app.get("/sales-summary", async (req, res) => {
    try {
        const validOrderFilter = { total: { $gt: 0 } };

        const orders = await Order.find(validOrderFilter).sort({ createdAt: -1 }).limit(5);
        const totalOrders = await Order.countDocuments(validOrderFilter);

        const revenueAgg = await Order.aggregate([
            { $match: validOrderFilter },
            { $group: { _id: null, revenue: { $sum: "$total" } } }
        ]);
        const totalRevenue = revenueAgg?.[0]?.revenue || 0;

        res.json({
            success: true,
            totalOrders,
            totalRevenue,
            recentOrders: orders.map((o) => ({
                id: o._id,
                total: o.total,
                createdAt: o.createdAt,
                itemsCount: Array.isArray(o.items) ? o.items.length : 0,
                customerName: o.customerName || ""
            }))
        });
    } catch (err) {
        res.status(500).json({ success: false, message: "Error fetching sales summary" });
    }
});

/* ================= START ================= */

const PORT = Number(process.env.PORT) || 5000;

const server = app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});

server.on("error", (err) => {
    if (err && err.code === "EADDRINUSE") {
        console.error(`❌ Port ${PORT} is already in use.`);
        console.error("If the backend is already running, don't start it again.");
        console.error("Stop the existing process (Ctrl+C) or run with a different port, e.g.: PORT=5001 node server.js");
        process.exit(1);
    }
    console.error("❌ Server error:", err);
    process.exit(1);
});