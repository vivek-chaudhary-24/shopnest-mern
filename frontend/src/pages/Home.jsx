import React, { useEffect, useState } from 'react';
import ProductCard from '../components/ProductCard';

const API_BASE = 'https://shopnest-backend-0uwd.onrender.com';

const getTokenFromStorage = () => {
  try {
    const raw = localStorage.getItem('userInfo');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.token || null;
  } catch (err) {
    return null;
  }
};

const Home = () => {
  const [products, setProducts] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [recType, setRecType] = useState('trending');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        // 1. Featured Products
        const res = await fetch(`${API_BASE}/api/products`);
        const data = await res.json();
        const productList = Array.isArray(data) ? data : [];
        setProducts(productList.slice(0, 4));

        // 2. Personalized / Trending Recommendations
        const token = getTokenFromStorage();
        if (token) {
          const recRes = await fetch(`${API_BASE}/api/products/recommendations`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          if (recRes.ok) {
            const recData = await recRes.json();
            setRecommendations(recData.products || []);
            setRecType(recData.type || 'personalized');
          } else {
            setRecommendations(productList.slice(0, 4));
            setRecType('trending');
          }
        } else {
          setRecommendations(productList.slice(0, 4));
          setRecType('trending');
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchHomeData();
  }, []);

  return (
    <div className="home-container">
      <div className="hero-banner">
        <h1>Welcome to ShopNest</h1>
        <p>Discover the best products at unbeatable prices.</p>
      </div>

      <h2>Featured Products</h2>
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}

      {!loading && recommendations.length > 0 && (
        <div className="recommendations-section">
          <h2>
            {recType === 'personalized'
              ? 'Recommended For You'
              : 'Trending Products'}
          </h2>
          <div className="product-grid">
            {recommendations.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;