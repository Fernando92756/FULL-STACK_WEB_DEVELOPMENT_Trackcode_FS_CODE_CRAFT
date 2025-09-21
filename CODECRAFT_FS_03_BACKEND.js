const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { Sequelize, DataTypes } = require('sequelize');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: './database.sqlite',
});

// Modelo Produto
const Product = sequelize.define('Product', {
    name: { type: DataTypes.STRING, allowNull: false },
    description: DataTypes.TEXT,
    price: { type: DataTypes.FLOAT, allowNull: false },
    imageUrl: DataTypes.STRING,
});

sequelize.sync({ alter: true });

// CRUD Produtos (apenas GET para listagem, POST para admin simulado)
app.get('/products', async (req, res) => {
    const products = await Product.findAll();
    res.json(products);
});

app.post('/products', async (req, res) => {
    try {
        const product = await Product.create(req.body);
        res.status(201).json(product);
    } catch (err) {
        res.status(400).json({ message: 'Erro ao criar produto', error: err.message });
    }
});

// Iniciar servidor
app.listen(4000, () => {
    console.log('Backend rodando na porta 4000');
});
