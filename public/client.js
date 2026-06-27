const socket = io();

let myUsername = null;
let myColor = null;
let typingTimeout = null;

const joinScreen    = document.getElementById('join-screen');
const chatScreen    = document.getElementById('chat-screen');
const usernameInput = document.getElementById('username-input');
const joinBtn       = document.getElementById('join-btn');
const messagesEl    = document.getElementById('messages');
const messageInput  = document.getElementById('message-input');
const sendBtn       = document.getElementById('send-btn');
const onlineCount   = document.getElementById('online-count');
const typingEl      = document.getElementById('typing-indicator');

// --- Join ---

function join() {
  const username = usernameInput.value.trim();
  if (!username) return;
  socket.emit('set-username', username);
}

joinBtn.addEventListener('click', join);
usernameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') join();
});

socket.on('username-set', ({ username, color }) => {
  myUsername = username;
  myColor = color;
  joinScreen.hidden = true;
  chatScreen.hidden = false;
  messageInput.focus();
});

// --- Send message ---

function sendMessage() {
  const text = messageInput.value.trim();
  if (!text) return;
  socket.emit('send-message', text);
  messageInput.value = '';
  socket.emit('stop-typing');
  clearTimeout(typingTimeout);
}

sendBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendMessage();
});

// --- Typing indicator ---

messageInput.addEventListener('input', () => {
  socket.emit('typing');
  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(() => socket.emit('stop-typing'), 2000);
});

// --- Helpers ---

function scrollToBottom() {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function addMessage({ username, color, text, time, mine }) {
  const div = document.createElement('div');
  div.className = `message ${mine ? 'mine' : 'theirs'}`;

  div.innerHTML = `
    <div class="message-meta">
      <span class="message-username" style="color: ${color}">${username}</span>
      <span>${time}</span>
    </div>
    <div class="message-bubble">${escapeHTML(text)}</div>
  `;

  messagesEl.appendChild(div);
  scrollToBottom();
}

function addSystemMessage(text) {
  const div = document.createElement('div');
  div.className = 'system-message';
  div.textContent = text;
  messagesEl.appendChild(div);
  scrollToBottom();
}

function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// --- Socket events ---

socket.on('new-message', ({ username, color, text, time }) => {
  addMessage({ username, color, text, time, mine: username === myUsername });
});

socket.on('user-joined', ({ username, onlineCount: count }) => {
  onlineCount.textContent = `${count} online`;
  addSystemMessage(`${username} joined the chat`);
});

socket.on('user-left', ({ username, onlineCount: count }) => {
  onlineCount.textContent = `${count} online`;
  addSystemMessage(`${username} left the chat`);
});

socket.on('user-typing', ({ username, color }) => {
  typingEl.innerHTML = `<span style="color:${color}">${username}</span> is typing...`;
});

socket.on('user-stop-typing', () => {
  typingEl.textContent = '';
});
