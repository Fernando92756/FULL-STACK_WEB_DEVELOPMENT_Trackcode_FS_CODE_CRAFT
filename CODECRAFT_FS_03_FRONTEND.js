import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { BrowserRouter as Router, Routes, Route, Link, useParams } from 'react-router-dom';

const API_URL = 'http://localhost:4000';

function ProductsList({ addToCart }) {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    axios.get(`${API_URL}/products`).then(res => setProducts(res.data));
  }, []);

  return (
    <div>
      <h2>Produtos</h2>
      <ul>
        {products.map(p => (
          <li key={p.id}>
            <Link to={`/product/${p.id}`}>
              <img src={p.imageUrl} alt={p.name} width="100" />
              <h3>{p.name}</h3>
            </Link>
            <p>Preço: R$ {p.price.toFixed(2)}</p>
            <button onClick={() => addToCart(p)}>Adicionar ao carrinho</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProductDetail({ addToCart }) {
  const { id } = useParams();
  const [product, setProduct] = useState(null);

  useEffect(() => {
    axios.get(`${API_URL}/products`).then(res => {
      const prod = res.data.find(p => p.id === parseInt(id));
      setProduct(prod);
    });
  }, [id]);

  if (!product) return <p>Carregando...</p>;

  return (
    <div>
      <h2>{product.name}</h2>
      <img src={product.imageUrl} alt={product.name} width="200" />
      <p>{product.description}</p>
      <p>Preço: R$ {product.price.toFixed(2)}</p>
      <button onClick={() => addToCart(product)}>Adicionar ao carrinho</button>
    </div>
  );
}

function Cart({ cartItems, removeFromCart }) {
  const total = cartItems.reduce((sum, item) => sum + item.price, 0);

  return (
    <div>
      <h2>Carrinho</h2>
      {cartItems.length === 0 ? <p>Sem itens no carrinho</p> : (
        <ul>
          {cartItems.map((item, idx) => (
            <li key={idx}>
              {item.name} - R$ {item.price.toFixed(2)} 
              <button onClick={() => removeFromCart(idx)}>Remover</button>
            </li>
          ))}
        </ul>
      )}
      <h3>Total: R$ {total.toFixed(2)}</h3>
      <button onClick={() => alert('Checkout simulado! Obrigado pela compra.')}>Finalizar Compra</button>
    </div>
  );
}

function App() {
  const [cart, setCart] = useState([]);

  const addToCart = (product) => {
    setCart([...cart, product]);
  };

  const removeFromCart = (index) => {
    let newCart = [...cart];
    newCart.splice(index, 1);
    setCart(newCart);
  };

  return (
    <Router>
      <header>
        <h1>Loja Local E-commerce</h1>
        <nav>
          <Link to="/">Produtos</Link> | <Link to="/cart">Carrinho ({cart.length})</Link>
        </nav>
      </header>

      <Routes>
        <Route path="/" element={<ProductsList addToCart={addToCart} />} />
        <Route path="/product/:id" element={<ProductDetail addToCart={addToCart} />} />
        <Route path="/cart" element={<Cart cartItems={cart} removeFromCart={removeFromCart} />} />
      </Routes>
    </Router>
  );
}

export default App;
