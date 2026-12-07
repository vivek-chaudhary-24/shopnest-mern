const Order = require('../models/Order');
const Product = require('../models/Product');

const getRecommendations = async (req, res) => {
  try {
    const userId = req.user?._id;

    if (!userId) {
      const trending = await Product.find().sort({ createdAt: -1 }).limit(4);
      return res.json({ type: 'trending', categories: [], products: trending });
    }

    // 1. User ke saare orders nikalo
    const orders = await Order.find({ userId });

    const purchasedProductIds = new Set();
    const categoryCount = {};
    const prices = [];

    for (const order of orders) {
      for (const item of order.items || []) {
        if (item.productId) {
          purchasedProductIds.add(String(item.productId));
        }
        if (typeof item.price === 'number') {
          prices.push(item.price);
        }
      }
    }

    const purchasedIdsArray = Array.from(purchasedProductIds);

    // 2. Khareede gaye products se unki categories nikalo
    if (purchasedIdsArray.length > 0) {
      const boughtProducts = await Product.find({ _id: { $in: purchasedIdsArray } });
      for (const prod of boughtProducts) {
        if (prod.category) {
          categoryCount[prod.category] = (categoryCount[prod.category] || 0) + 1;
        }
      }
    }

    // Sabse zyada khareedi gayi categories ko priority mein sort karo
    const preferredCategories = Object.entries(categoryCount)
      .sort((a, b) => b[1] - a[1])
      .map(([cat]) => cat);

    // Average price (optional similarity signal)
    const avgPrice =
      prices.length > 0 ? prices.reduce((acc, val) => acc + val, 0) / prices.length : null;

    let recommendations = [];

    // 3. Preferred categories se un-purchased products lao
    if (preferredCategories.length > 0) {
      recommendations = await Product.find({
        category: { $in: preferredCategories },
        _id: { $nin: purchasedIdsArray },
      }).limit(4);

      // Agar same category mein aur products hain toh price closeness ke hisab se sort kar do
      if (avgPrice !== null && recommendations.length > 1) {
        recommendations.sort(
          (a, b) => Math.abs(a.price - avgPrice) - Math.abs(b.price - avgPrice)
        );
      }
    }

    // 4. Agar 4 se kam products mile toh baaki products se fill karo (already bought ko chhod kar)
    if (recommendations.length < 4) {
      const existingIds = [
        ...purchasedIdsArray,
        ...recommendations.map((p) => String(p._id)),
      ];

      const fillerProducts = await Product.find({
        _id: { $nin: existingIds },
      })
        .sort({ createdAt: -1 })
        .limit(4 - recommendations.length);

      recommendations = [...recommendations, ...fillerProducts];
    }

    return res.json({
      type: preferredCategories.length > 0 ? 'personalized' : 'trending',
      categories: preferredCategories,
      products: recommendations,
    });
  } catch (error) {
    console.error('Recommendation error:', error);
    res.status(500).json({ message: 'Failed to load recommendations' });
  }
};

module.exports = { getRecommendations };