const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const bodyParser = require('body-parser');
const WebSocket = require('ws');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const JWT_SECRET = 'seusecretodejwt_aqui';
const PORT = 4000;

// Usuários registrados (armazenamento em memória para demo)
const users = [];
// Mapeia username para conexão WebSocket e sala
const clients = new Map();

// Registro simples
app.post('/register', async (req, res) => {
  const { username, password } = req.body;
  if (users.find(u => u.username === username)) {
    return res.status(400).json({ message: 'Usuário já existe' });
  }
  const hash = await bcrypt.hash(password, 10);
  users.push({ username, password: hash });
  res.status(201).json({ message: 'Usuário registrado' });
});

// Login simples
app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username);
  if (!user) return res.status(400).json({ message: 'Usuário não encontrado' });

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(400).json({ message: 'Senha incorreta' });

  const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '1h' });
  res.json({ token });
});

// Servidor HTTP
const server = app.listen(PORT, () => console.log(`Backend rodando na porta ${PORT}`));

// Servidor WebSocket
const wss = new WebSocket.Server({ server });

function broadcastMessage(room, message, sender) {
  for (const [username, client] of clients.entries()) {
    if (client.room === room && username !== sender && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(JSON.stringify(message));
    }
  }
}

wss.on('connection', (ws, req) => {
  let currentUser = null;
  let currentRoom = null;

  ws.on('message', message => {
    try {
      const data = JSON.parse(message);

      // Autenticação com token JWT
      if (data.type === 'auth') {
        const { token } = data;
        jwt.verify(token, JWT_SECRET, (err, decoded) => {
          if (err) {
            ws.send(JSON.stringify({ type: 'error', message: 'Token inválido' }));
            ws.close();
          } else {
            currentUser = decoded.username;
            clients.set(currentUser, { ws, room: null });
            ws.send(JSON.stringify({ type: 'auth_success' }));
          }
        });
      }

      if (!currentUser) {
        ws.send(JSON.stringify({ type: 'error', message: 'Não autenticado' }));
        return;
      }

      switch(data.type) {
        case 'join_room':
          currentRoom = data.room;
          clients.get(currentUser).room = currentRoom;
          ws.send(JSON.stringify({ type: 'joined_room', room: currentRoom }));
          break;

        case 'send_message':
          if (!currentRoom) {
            ws.send(JSON.stringify({ type: 'error', message: 'Não entrou em nenhuma sala' }));
            return;
          }
          const msg = {
            type: 'new_message',
            room: currentRoom,
            sender: currentUser,
            text: data.text,
            timestamp: new Date().toISOString()
          };
          broadcastMessage(currentRoom, msg, currentUser);
          ws.send(JSON.stringify(msg)); // Envia também para o remetente
          break;

        default:
          ws.send(JSON.stringify({ type: 'error', message: 'Tipo desconhecido' }));
      }
    } catch (err) {
      ws.send(JSON.stringify({ type: 'error', message: 'Erro no processamento da mensagem' }));
    }
  });

  ws.on('close', () => {
    if (currentUser) {
      clients.delete(currentUser);
    }
  });
});
