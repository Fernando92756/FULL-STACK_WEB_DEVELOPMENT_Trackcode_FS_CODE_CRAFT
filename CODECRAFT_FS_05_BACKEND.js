const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const { Sequelize, DataTypes } = require('sequelize');

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const JWT_SECRET = 'seusecretodejwt_aqui';

// Configurar Sequelize e SQLite
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: './database.sqlite',
});

// Modelos

const User = sequelize.define('User', {
  username: { type: DataTypes.STRING, unique: true },
  password: DataTypes.STRING,
  bio: DataTypes.TEXT,
});

const Post = sequelize.define('Post', {
  content: DataTypes.TEXT,
  imageUrl: DataTypes.STRING,
});

const Comment = sequelize.define('Comment', {
  content: DataTypes.TEXT,
});

const Like = sequelize.define('Like', {});

// Relacionamentos
User.hasMany(Post);
Post.belongsTo(User);

User.hasMany(Comment);
Comment.belongsTo(User);

Post.hasMany(Comment);
Comment.belongsTo(Post);

User.belongsToMany(Post, { through: Like, as: 'LikedPosts' });
Post.belongsToMany(User, { through: Like, as: 'Likers' });

// Sincronizar banco
sequelize.sync({ alter: true });

// Middleware autenticação JWT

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

// Upload config Multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname)),
});
const upload = multer({ storage });

// Registro
app.post('/register', async (req, res) => {
  const { username, password, bio } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  try {
    const user = await User.create({ username, password: hashedPassword, bio });
    res.status(201).json({ message: 'Usuário criado' });
  } catch (err) {
    res.status(400).json({ message: 'Erro no registro', error: err.message });
  }
});

// Login
app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ where: { username } });
  if (!user) return res.status(400).json({ message: 'Usuário inválido' });

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(400).json({ message: 'Senha incorreta' });

  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '1h' });
  res.json({ token });
});

// Criar post (com opcional upload de imagem)
app.post('/posts', authenticateToken, upload.single('image'), async (req, res) => {
  const { content } = req.body;
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
  try {
    const post = await Post.create({ content, imageUrl, UserId: req.user.id });
    res.status(201).json(post);
  } catch (err) {
    res.status(400).json({ message: 'Erro ao criar post', error: err.message });
  }
});

// Listar posts com usuário, likes e comentários
app.get('/posts', async (req, res) => {
  const posts = await Post.findAll({
    include: [
      { model: User, attributes: ['id', 'username'] },
      { model: Comment, include: [{ model: User, attributes: ['id', 'username'] }] },
      { model: User, as: 'Likers', attributes: ['id'] }
    ],
    order: [['createdAt', 'DESC']]
  });
  res.json(posts);
});

// Curtir post
app.post('/posts/:id/like', authenticateToken, async (req, res) => {
  const postId = req.params.id;
  const userId = req.user.id;

  try {
    // Evitar curtidas duplicadas
    const existing = await Like.findOne({ where: { PostId: postId, UserId: userId }});
    if (existing) return res.status(400).json({ message: 'Post já curtido' });

    await Like.create({ PostId: postId, UserId: userId });
    res.json({ message: 'Post curtido' });
  } catch (err) {
    res.status(400).json({ message: 'Erro ao curtir post' });
  }
});

// Comentar post
app.post('/posts/:id/comment', authenticateToken, async (req, res) => {
  const postId = req.params.id;
  const userId = req.user.id;
  const { content } = req.body;

  if (!content) return res.status(400).json({ message: 'Comentário vazio' });

  try {
    const comment = await Comment.create({ content, PostId: postId, UserId: userId });
    res.json(comment);
  } catch (err) {
    res.status(400).json({ message: 'Erro ao comentar' });
  }
});

// Start server
app.listen(4000, () => {
  console.log('Backend rodando na porta 4000');
});
