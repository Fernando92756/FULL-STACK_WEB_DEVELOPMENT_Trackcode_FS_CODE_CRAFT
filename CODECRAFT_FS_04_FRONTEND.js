import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import jwt_decode from 'jwt-decode';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

const API_URL = 'http://localhost:4000';

function Login({ setToken }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  const handleLogin = async e => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/login`, { username, password });
      setToken(res.data.token);
      setMessage('');
    } catch (err) {
      setMessage(err.response?.data?.message || 'Erro no login');
    }
  };

  return (
    <div>
      <h2>Login</h2>
      <form onSubmit={handleLogin}>
        <input value={username} onChange={e => setUsername(e.target.value)} placeholder="Usuário" required />
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Senha" required />
        <button type="submit">Entrar</button>
      </form>
      <p>{message}</p>
    </div>
  );
}

function Chat({ token }) {
  const [room, setRoom] = useState('');
  const [connectedRoom, setConnectedRoom] = useState(null);
  const [messageInput, setMessageInput] = useState('');
  const [messages, setMessages] = useState([]);
  const wsRef = useRef(null);

  useEffect(() => {
    if (!token) return;
    wsRef.current = new WebSocket('ws://localhost:4000');

    wsRef.current.onopen = () => {
      wsRef.current.send(JSON.stringify({ type: 'auth', token }));
    };

    wsRef.current.onmessage = e => {
      const data = JSON.parse(e.data);
      if (data.type === 'auth_success') {
        console.log('Autenticado via websocket');
      } else if (data.type === 'joined_room') {
        setConnectedRoom(data.room);
        setMessages([]);
      } else if (data.type === 'new_message') {
        setMessages(prev => [...prev, data]);
      } else if (data.type === 'error') {
        console.error(data.message);
      }
    };

    wsRef.current.onclose = () => {
      console.log('Conexão websocket fechada');
    };

    return () => wsRef.current.close();
  }, [token]);

  const joinRoom = () => {
    if (room && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'join_room', room }));
    }
  };

  const sendMessage = () => {
    if (messageInput && connectedRoom && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'send_message', text: messageInput }));
      setMessageInput('');
    }
  };

  return (
    <div>
      <h2>Chat em tempo real</h2>
      {!connectedRoom ? (
        <div>
          <input placeholder="Nome da sala" value={room} onChange={e => setRoom(e.target.value)} />
          <button onClick={joinRoom}>Entrar na sala</button>
        </div>
      ) : (
        <div>
          <p>Sala atual: {connectedRoom}</p>
          <div style={{ border: '1px solid black', height: '300px', overflowY: 'scroll', padding: '5px' }}>
            {messages.map((msg, idx) => (
              <div key={idx}><b>{msg.sender}</b>: {msg.text} <small>({new Date(msg.timestamp).toLocaleTimeString()})</small></div>
            ))}
          </div>
          <input
            value={messageInput}
            onChange={e => setMessageInput(e.target.value)}
            placeholder="Digite sua mensagem"
            onKeyDown={e => e.key === 'Enter' && sendMessage()}
          />
          <button onClick={sendMessage}>Enviar</button>
        </div>
      )}
    </div>
  );
}

function ProtectedRoute({ token, children }) {
  if (!token) {
    return <Navigate to="/" />;
  }
  return children;
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || null);

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
  }, [token]);

  return (
    <Router>
      <Routes>
        <Route path="/" element={!token ? <Login setToken={setToken} /> : <Navigate to="/chat" />} />
        <Route path="/chat" element={
          <ProtectedRoute token={token}>
            <Chat token={token} />
          </ProtectedRoute>
        } />
      </Routes>
    </Router>
  );
}

export default App;
