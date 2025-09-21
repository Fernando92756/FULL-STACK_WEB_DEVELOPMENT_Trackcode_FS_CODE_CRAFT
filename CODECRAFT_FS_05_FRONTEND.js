import React, { useState, useEffect } from 'react';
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

function CreatePost({ token, refreshPosts }) {
  const [content, setContent] = useState('');
  const [image, setImage] = useState(null);
  const [message, setMessage] = useState('');

  const handlePost = async e => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('content', content);
      if(image) formData.append('image', image);

      await axios.post(`${API_URL}/posts`, formData, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
      });
      setContent('');
      setImage(null);
      setMessage('Post criado com sucesso');
      refreshPosts();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Erro ao criar post');
    }
  };

  return (
    <div>
      <h3>Criar Post</h3>
      <form onSubmit={handlePost}>
        <textarea value={content} onChange={e => setContent(e.target.value)} placeholder="Conteúdo" required />
        <input type="file" accept="image/*,video/*" onChange={e => setImage(e.target.files[0])} />
        <button type="submit">Postar</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}

function Posts({ token }) {
  const [posts, setPosts] = useState([]);
  const [message, setMessage] = useState('');

  const fetchPosts = () => {
    axios.get(`${API_URL}/posts`).then(res => setPosts(res.data));
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const likePost = async id => {
    try {
      await axios.post(`${API_URL}/posts/${id}/like`, {}, { headers: { Authorization: `Bearer ${token}` } });
      fetchPosts();
    } catch {
      setMessage('Erro ao curtir post');
    }
  };

  const [commentContent, setCommentContent] = useState('');
  const [commentingPost, setCommentingPost] = useState(null);

  const addComment = async (postId) => {
    if (!commentContent) return;
    try {
      await axios.post(`${API_URL}/posts/${postId}/comment`, { content: commentContent }, { headers: { Authorization: `Bearer ${token}` } });
      setCommentContent('');
      setCommentingPost(null);
      fetchPosts();
    } catch {
      setMessage('Erro ao comentar');
    }
  };

  return (
    <div>
      <CreatePost token={token} refreshPosts={fetchPosts} />
      {message && <p>{message}</p>}
      <h2>Posts</h2>
      {posts.length === 0 ? <p>Nenhum post ainda.</p> : posts.map(post => (
        <div key={post.id} style={{border: '1px solid gray', margin: '10px', padding: '10px'}}>
          <p><b>{post.User.username}</b></p>
          <p>{post.content}</p>
          {post.imageUrl && <img src={`http://localhost:4000${post.imageUrl}`} alt="post media" style={{maxWidth: '300px'}} />}
          <p>Curtidas: {post.Likers.length}</p>
          <button onClick={() => likePost(post.id)}>Curtir</button>

          <div>
            <h4>Comentários</h4>
            {post.Comments.map(c => (
              <p key={c.id}><b>{c.User.username}</b>: {c.content}</p>
            ))}
            {commentingPost === post.id ? (
              <>
                <input value={commentContent} onChange={e => setCommentContent(e.target.value)} placeholder='Escreva um comentário'/>
                <button onClick={() => addComment(post.id)}>Enviar</button>
                <button onClick={() => {setCommentingPost(null); setCommentContent('')}}>Cancelar</button>
              </>
            ) : (
              <button onClick={() => setCommentingPost(post.id)}>Comentar</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function ProtectedRoute({ token, children }) {
  if (!token) return <Navigate to="/" />;
  return children;
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || null);

  useEffect(() => {
    if (token) localStorage.setItem('token', token);
    else localStorage.removeItem('token');
  }, [token]);

  return (
    <Router>
      <Routes>
        <Route path="/" element={!token ? <Login setToken={setToken} /> : <Navigate to="/posts" />} />
        <Route path="/posts" element={<ProtectedRoute token={token}><Posts token={token} /></ProtectedRoute>} />
      </Routes>
    </Router>
  );
}

export default App;
