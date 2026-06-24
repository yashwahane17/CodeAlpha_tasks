const express = require('express');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

// ─── POST /api/orders ──────────────────────────────────
// Place a new order. Body: { shippingAddress, paymentInfo }
router.post('/', async (req, res) => {
  try {
    const { shippingAddress, paymentInfo } = req.body;

    // Validate shipping fields
    const { fullName, phone, address, city, pin, state } = shippingAddress || {};
    if (!fullName || !phone || !address || !city || !pin || !state) {
      return res.status(400).json({ message: 'All shipping fields are required' });
    }

    // Get user's cart
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty' });
    }

    // Build order items + calculate total
    let totalAmount = 0;
    const items = cart.items.map(item => {
      const lineTotal = item.product.price * item.qty;
      totalAmount += lineTotal;
      return {
        product: item.product._id,
        name: item.product.name,
        price: item.product.price,
        emoji: item.product.emoji,
        qty: item.qty
      };
    });

    // Store only last 4 digits of card (never full card number)
    const cardLast4 = paymentInfo?.cardNumber
      ? paymentInfo.cardNumber.replace(/\s/g, '').slice(-4)
      : '****';

    const order = await Order.create({
      user: req.user._id,
      items,
      shippingAddress,
      paymentInfo: { cardLast4, method: 'card' },
      totalAmount
    });

    // Clear the cart after order
    cart.items = [];
    await cart.save();

    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── GET /api/orders ───────────────────────────────────
// Get all orders for logged-in user
router.get('/', async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── GET /api/orders/:id ───────────────────────────────
// Get a specific order (must belong to user)
router.get('/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('user', 'name email');
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Users can only see their own orders; admins can see all
    if (order.user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── PUT /api/orders/:id/status ────────────────────────
// Admin only — update order status
router.put('/:id/status', adminOnly, async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json(order);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ─── GET /api/orders/admin/all ─────────────────────────
// Admin only — get all orders from all users
router.get('/admin/all', adminOnly, async (req, res) => {
  try {
    const orders = await Order.find().populate('user', 'name email').sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
