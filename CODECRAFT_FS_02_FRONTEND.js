import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';

const API_URL = 'http://localhost:4000';

function Login({ setToken }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API_URL}/login`, { username, password });
      setToken(response.data.token);
      setMessage('');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Erro no login');
    }
  };

  return (
    <div>
      <h2>Login</h2>
      <form onSubmit={handleLogin}>
        <input
          type="text"
          value={username}
          placeholder="Usuário"
          onChange={e => setUsername(e.target.value)}
          required
        />
        <input
          type="password"
          value={password}
          placeholder="Senha"
          onChange={e => setPassword(e.target.value)}
          required
        />
        <button type="submit">Entrar</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}

function EmployeeList({ token }) {
  const [employees, setEmployees] = useState([]);
  const [editingEmp, setEditingEmp] = useState(null);
  const [form, setForm] = useState({ name: '', position: '', department: '', email: '', phone: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const headers = { Authorization: `Bearer ${token}` };

  const fetchEmployees = async () => {
    try {
      const res = await axios.get(`${API_URL}/employees`, { headers });
      setEmployees(res.data);
      setError('');
    } catch {
      setError('Erro ao obter a lista de funcionários');
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/employees`, form, { headers });
      setForm({ name: '', position: '', department: '', email: '', phone: '' });
      fetchEmployees();
      setMessage('Funcionário adicionado com sucesso!');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Erro ao adicionar funcionário');
    }
  };

  const handleEdit = (emp) => {
    setEditingEmp(emp.id);
    setForm({ name: emp.name, position: emp.position, department: emp.department, email: emp.email, phone: emp.phone });
    setMessage('');
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`${API_URL}/employees/${editingEmp}`, form, { headers });
      setEditingEmp(null);
      setForm({ name: '', position: '', department: '', email: '', phone: '' });
      fetchEmployees();
      setMessage('Funcionário atualizado com sucesso!');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Erro ao atualizar funcionário');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Confirma a exclusão deste funcionário?')) return;
    try {
      await axios.delete(`${API_URL}/employees/${id}`, { headers });
      fetchEmployees();
      setMessage('Funcionário deletado com sucesso!');
    } catch {
      setMessage('Erro ao deletar funcionário');
    }
  };

  return (
    <div>
      <h2>Funcionários</h2>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      {message && <p>{message}</p>}

      <form onSubmit={editingEmp ? handleUpdate : handleAdd}>
        <input name="name" placeholder="Nome" value={form.name} onChange={handleChange} required />
        <input name="position" placeholder="Cargo" value={form.position} onChange={handleChange} />
        <input name="department" placeholder="Departamento" value={form.department} onChange={handleChange} />
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required />
        <input name="phone" placeholder="Telefone" value={form.phone} onChange={handleChange} />
        <button type="submit">{editingEmp ? 'Atualizar' : 'Adicionar'}</button>
        {editingEmp && <button type="button" onClick={() => { setEditingEmp(null); setForm({ name: '', position: '', department: '', email: '', phone: '' }); }}>Cancelar</button>}
      </form>

      <ul>
        {employees.map(emp => (
          <li key={emp.id}>
            <b>{emp.name}</b> - {emp.position} - {emp.department} - {emp.email} - {emp.phone}
            <button onClick={() => handleEdit(emp)}>Editar</button>
            <button onClick={() => handleDelete(emp.id)}>Deletar</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProtectedRoute({ token, children }) {
  if (!token) {
    return <Navigate to="/login" />;
  }
  return children;
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
  }, [token]);

  return (
    <Router>
      <nav>
        {token
          ? <button onClick={() => setToken(null)}>Sair</button>
          : <Link to="/login">Login</Link>
        }
      </nav>
      <Routes>
        <Route path="/" element={<Navigate to="/employees" />} />
        <Route path="/login" element={<Login setToken={setToken} />} />
        <Route path="/employees" element={
          <ProtectedRoute token={token}>
            <EmployeeList token={token} />
          </ProtectedRoute>
        } />
      </Routes>
    </Router>
  );
}

export default App;
