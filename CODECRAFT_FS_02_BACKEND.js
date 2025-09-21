const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Sequelize, DataTypes } = require('sequelize');

const app = express();

app.use(cors());
app.use(bodyParser.json());

const JWT_SECRET = 'seusecretodejwt_aqui';

// Configuração do banco SQLite
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: './database.sqlite',
});

// Modelo Usuário (Administrador)
const User = sequelize.define('User', {
  username: { type: DataTypes.STRING, unique: true },
  password: DataTypes.STRING,
  role: { type: DataTypes.STRING, defaultValue: 'admin' },
});

// Modelo Funcionário
const Employee = sequelize.define('Employee', {
  name: { type: DataTypes.STRING, allowNull: false },
  position: DataTypes.STRING,
  department: DataTypes.STRING,
  email: { type: DataTypes.STRING, unique: true, allowNull: false },
  phone: DataTypes.STRING,
});

// Sincronização do banco
sequelize.sync({ alter: true });

// Middleware para autenticar via JWT
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Token não fornecido' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Token inválido' });
    req.user = user;
    next();
  });
}

// Rota para registrar administrador (executar uma única vez)
app.post('/register', async (req, res) => {
  const { username, password } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({ username, password: hashedPassword });
    res.status(201).json({ message: 'Administrador criado com sucesso' });
  } catch (err) {
    res.status(400).json({ message: 'Erro ao criar administrador', error: err.message });
  }
});

// Login do usuário
app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ where: { username } });
  if (!user) return res.status(400).json({ message: 'Usuário inválido' });

  const validPassword = await bcrypt.compare(password, user.password);
  if (!validPassword) return res.status(400).json({ message: 'Senha incorreta' });

  const token = jwt.sign({ username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '1h' });
  res.json({ token });
});

// CRUD Funcionários com autenticação

app.get('/employees', authenticateToken, async (req, res) => {
  const employees = await Employee.findAll();
  res.json(employees);
});

app.post('/employees', authenticateToken, async (req, res) => {
  try {
    const emp = await Employee.create(req.body);
    res.status(201).json(emp);
  } catch (err) {
    res.status(400).json({ message: 'Erro ao criar funcionário', error: err.message });
  }
});

app.put('/employees/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  try {
    const emp = await Employee.findByPk(id);
    if (!emp) return res.status(404).json({ message: 'Funcionário não encontrado' });
    await emp.update(req.body);
    res.json(emp);
  } catch (err) {
    res.status(400).json({ message: 'Erro ao atualizar funcionário', error: err.message });
  }
});

app.delete('/employees/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  try {
    const emp = await Employee.findByPk(id);
    if (!emp) return res.status(404).json({ message: 'Funcionário não encontrado' });
    await emp.destroy();
    res.json({ message: 'Funcionário deletado com sucesso' });
  } catch (err) {
    res.status(400).json({ message: 'Erro ao deletar funcionário', error: err.message });
  }
});

// Iniciando servidor
app.listen(4000, () => {
  console.log('Backend rodando na porta 4000');
});
