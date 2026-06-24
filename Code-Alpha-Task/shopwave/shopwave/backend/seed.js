// Run this once to populate your database with sample products
// Command: node seed.js

require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');

const products = [
  // ── ELECTRONICS ──────────────────────────────────────
  { name: "Wireless Pro Headphones",   category: "Electronics", price: 7999,  emoji: "🎧", rating: 5, desc: "40hr battery, active noise-cancellation, studio-grade sound. Foldable design with premium carrying case.", tags: ["ANC","Bluetooth","40h battery"], isNew: true },
  { name: "Mechanical Keyboard",       category: "Electronics", price: 9499,  emoji: "⌨️", rating: 5, desc: "Tactile clicky switches, per-key RGB lighting, CNC aluminum frame. Hot-swappable — change switches without soldering.", tags: ["RGB","Hot-swap","USB-C"], isNew: true },
  { name: "Smartwatch Series 9",       category: "Electronics", price: 14999, emoji: "⌚", rating: 5, desc: "AMOLED always-on display, ECG monitor, blood oxygen sensor, 14-day battery life, built-in GPS.", tags: ["ECG","AMOLED","GPS"], isNew: true },
  { name: "Wireless Earbuds Pro",      category: "Electronics", price: 3999,  emoji: "🎵", rating: 5, desc: "6mm drivers, 28hr total playtime with case, IPX5 sweat-proof, multipoint connection for 2 devices at once.", tags: ["IPX5","28hr","Multipoint"], isNew: true },
  { name: "Gaming Mouse RGB",          category: "Electronics", price: 2499,  emoji: "🖱️", rating: 4, desc: "16000 DPI optical sensor, 7 programmable buttons, per-key RGB, braided cable. Ambidextrous design.", tags: ["16000 DPI","RGB","Gaming"] },
  { name: "4K Webcam",                 category: "Electronics", price: 8999,  emoji: "📷", rating: 4, desc: "4K 30fps / 1080p 60fps, autofocus, built-in stereo mic with noise cancellation. Plug and play, no drivers needed.", tags: ["4K","Autofocus","Plug & Play"], isNew: true },
  { name: "Portable SSD 1TB",         category: "Electronics", price: 6499,  emoji: "💾", rating: 5, desc: "Read 1050 MB/s write 1000 MB/s. USB-C 3.2 Gen 2. Shock-proof, drop-proof up to 3m. Fits in your pocket.", tags: ["1TB","USB-C","Shock-proof"] },
  { name: "Bluetooth Speaker",        category: "Electronics", price: 2999,  emoji: "🔊", rating: 4, desc: "360° surround sound, 24hr battery, IPX7 waterproof. Pair two together for true stereo. Great for outdoors.", tags: ["IPX7","24hr","360° sound"] },
  { name: "Smart LED Strip 5m",       category: "Electronics", price: 1499,  emoji: "💡", rating: 4, desc: "16 million colors, Wi-Fi + app control, works with Alexa & Google Home. Music sync mode included.", tags: ["Wi-Fi","Alexa","Music sync"] },
  { name: "Laptop Stand Aluminium",   category: "Electronics", price: 1899,  emoji: "💻", rating: 4, desc: "Adjustable height 5-position, holds up to 20kg, foldable and portable. Compatible with all laptops 10–17 inch.", tags: ["Foldable","Aluminium","Universal"] },
  { name: "USB-C Hub 9-in-1",         category: "Electronics", price: 3299,  emoji: "🔌", rating: 5, desc: "HDMI 4K, 3× USB-A, SD/microSD, USB-C PD 100W, ethernet. One cable connects everything on your desk.", tags: ["9-in-1","4K HDMI","100W PD"], isNew: true },
  { name: "Noise Cancelling Mic",     category: "Electronics", price: 5499,  emoji: "🎙️", rating: 4, desc: "Cardioid condenser mic, USB-C, tap-to-mute button, gain control knob. Perfect for streaming and podcasting.", tags: ["Condenser","USB-C","Streaming"] },

  // ── FASHION ──────────────────────────────────────────
  { name: "Leather Weekend Bag",      category: "Fashion", price: 4599, emoji: "👜", rating: 4, desc: "Full-grain leather travel bag, brass hardware, cotton lining. Fits carry-on overhead bin. Unisex design.", tags: ["Leather","Carry-on","Unisex"] },
  { name: "Minimalist Wallet",        category: "Fashion", price: 899,  emoji: "👝", rating: 4, desc: "RFID-blocking slim cardholder. Holds 8 cards + cash. Full-grain leather, available in 5 colors.", tags: ["RFID","Slim","Leather"] },
  { name: "Linen Co-ord Set",         category: "Fashion", price: 2799, emoji: "👕", rating: 4, desc: "Breathable linen shirt + matching trousers. Perfect for summer travel, office casual, or evening outings.", tags: ["Linen","Breathable","Co-ord"] },
  { name: "Aviator Sunglasses",       category: "Fashion", price: 1599, emoji: "🕶️", rating: 4, desc: "UV400 polarized lenses, stainless steel frame, spring hinges. Comes in 6 colorways with a hard case.", tags: ["UV400","Polarized","Unisex"], isNew: true },
  { name: "Canvas Backpack 25L",      category: "Fashion", price: 2199, emoji: "🎒", rating: 5, desc: "Waxed canvas, leather straps, padded laptop sleeve up to 15 inch. Water-resistant, vintage military style.", tags: ["Canvas","15\" laptop","Water-resistant"] },
  { name: "Wrist Watch Classic",      category: "Fashion", price: 5999, emoji: "🕰️", rating: 5, desc: "Automatic movement, sapphire crystal glass, 50m water resistance, genuine leather strap. Timeless design.", tags: ["Automatic","Sapphire","50m WR"], isNew: true },
  { name: "Silk Pocket Square",       category: "Fashion", price: 699,  emoji: "🧣", rating: 4, desc: "100% pure silk, hand-rolled edges, 30×30 cm. Adds a refined touch to any blazer or suit jacket.", tags: ["Silk","Handmade","Formal"] },
  { name: "Chelsea Boots",            category: "Fashion", price: 4999, emoji: "👢", rating: 4, desc: "Genuine leather upper, elastic side panels, stacked heel, rubber sole. Versatile for smart-casual to formal.", tags: ["Leather","Elastic","Stacked heel"] },

  // ── SPORTS ───────────────────────────────────────────
  { name: "Running Shoes X7",         category: "Sports", price: 6299, emoji: "👟", rating: 4, desc: "Carbon-fiber plate, responsive foam midsole, engineered knit upper. Shave seconds off your personal best.", tags: ["Carbon plate","Lightweight","Trail-ready"] },
  { name: "Yoga Mat Pro",             category: "Sports", price: 2199, emoji: "🧘", rating: 4, desc: "6mm thick anti-slip natural rubber, alignment lines printed, eco-certified. Lightweight carry strap included.", tags: ["Natural rubber","Anti-slip","Eco"] },
  { name: "Resistance Bands Set",     category: "Sports", price: 799,  emoji: "💪", rating: 4, desc: "5 bands from 5kg to 50kg resistance. Natural latex, anti-snap, includes door anchor and exercise guide.", tags: ["5 levels","Latex","Door anchor"] },
  { name: "Jump Rope Speed Cable",    category: "Sports", price: 599,  emoji: "🪢", rating: 4, desc: "Adjustable steel cable, ball-bearing handles, tangle-free. Suitable for beginners to double-unders.", tags: ["Steel cable","Ball bearing","Adjustable"] },
  { name: "Water Bottle 1L Insulated",category: "Sports", price: 1299, emoji: "🚰", rating: 5, desc: "Triple-wall vacuum insulation keeps cold 48hr, hot 24hr. Leak-proof lid, BPA-free stainless steel.", tags: ["1 Litre","48hr cold","BPA-free"], isNew: true },
  { name: "Gym Gloves Pro",           category: "Sports", price: 699,  emoji: "🥊", rating: 4, desc: "Half-finger design, wrist wrap support, anti-slip silicone grip. Machine washable, sizes XS to XXL.", tags: ["Wrist support","Anti-slip","Washable"] },

  // ── LIFESTYLE ────────────────────────────────────────
  { name: "Aroma Diffuser Kit",       category: "Lifestyle", price: 1299, emoji: "🕯️", rating: 4, desc: "Ultrasonic mist diffuser + 8 essential oils (lavender, eucalyptus, peppermint and more). 10-hour run time.", tags: ["Essential oils","LED","10hr"] },
  { name: "Pour-Over Coffee Set",     category: "Lifestyle", price: 3499, emoji: "☕", rating: 5, desc: "Hand-blown borosilicate glass dripper, precision gooseneck kettle, reusable filter and micro-roast starter pack.", tags: ["Borosilicate","Gooseneck","Gift-ready"] },
  { name: "LED Desk Lamp",            category: "Lifestyle", price: 1799, emoji: "🪔", rating: 4, desc: "3 color temperatures (warm/neutral/cool), 5 brightness levels, USB-A charging port, touch dimmer control.", tags: ["USB charging","Eye-care","Foldable"] },
  { name: "Indoor Plant Pot Set",     category: "Lifestyle", price: 1099, emoji: "🪴", rating: 4, desc: "Set of 3 ceramic pots with bamboo trays. Drainage holes, matte finish. Sizes: 4\", 6\", 8\". Perfect for succulents.", tags: ["Ceramic","Set of 3","Drainage"] },
  { name: "Scented Soy Candle Set",   category: "Lifestyle", price: 899,  emoji: "🕯️", rating: 5, desc: "Set of 4 hand-poured soy wax candles. Scents: sandalwood, vanilla, jasmine, cedarwood. 40hr burn time each.", tags: ["Soy wax","40hr burn","Hand-poured"], isNew: true },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    await Product.deleteMany({});
    console.log('🗑️  Cleared existing products');

    const toInsert = products.map(p => ({ ...p, description: p.desc }));
    await Product.insertMany(toInsert);
    console.log(`🌱 Seeded ${toInsert.length} products successfully!`);

    await mongoose.disconnect();
    console.log('✅ Done! Run: npm run dev');
  } catch (err) {
    console.error('❌ Seed error:', err.message);
    process.exit(1);
  }
}

seed();
