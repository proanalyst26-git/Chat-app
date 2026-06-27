const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

const users = new Map(); // socketId -> { username, color }

const COLORS = [
  '#60a5fa', '#f87171', '#34d399', '#fbbf24',
  '#a78bfa', '#f472b6', '#38bdf8', '#fb923c',
];

let colorIndex = 0;
function nextColor() {
  const color = COLORS[colorIndex % COLORS.length];
  colorIndex++;
  return color;
}

io.on('connection', (socket) => {
  console.log(`Connected: ${socket.id}`);

  socket.on('set-username', (username) => {
    const trimmed = username.trim().slice(0, 20);
    if (!trimmed) return;

    const color = nextColor();
    users.set(socket.id, { username: trimmed, color });

    socket.emit('username-set', { username: trimmed, color });

    io.emit('user-joined', {
      username: trimmed,
      color,
      onlineCount: users.size,
    });

    console.log(`${trimmed} joined. Online: ${users.size}`);
  });

  socket.on('send-message', (text) => {
    const user = users.get(socket.id);
    if (!user || !text.trim()) return;

    io.emit('new-message', {
      username: user.username,
      color: user.color,
      text: text.trim().slice(0, 500),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
  });

  socket.on('typing', () => {
    const user = users.get(socket.id);
    if (!user) return;
    socket.broadcast.emit('user-typing', { username: user.username, color: user.color });
  });

  socket.on('stop-typing', () => {
    socket.broadcast.emit('user-stop-typing');
  });

  socket.on('disconnect', () => {
    const user = users.get(socket.id);
    if (user) {
      users.delete(socket.id);
      io.emit('user-left', {
        username: user.username,
        onlineCount: users.size,
      });
      console.log(`${user.username} left. Online: ${users.size}`);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Chat server running on http://localhost:${PORT}`));
