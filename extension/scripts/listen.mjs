// Stands in for the Mac app during a hand test: listens on the protocol port
// and prints every frame the extension sends, with the wall-clock time and
// the gap since the previous frame. Quit the real app first (same port).
//
//   npm run listen
import { WebSocketServer } from 'ws';

const port = Number(process.env.UNDERTITLE_APP_PORT || 38917);
const server = new WebSocketServer({
  host: '127.0.0.1',
  port,
  verifyClient: ({ origin }) => typeof origin === 'string' && origin.startsWith('chrome-extension://'),
});

const clock = () => new Date().toTimeString().slice(0, 8);

server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE' ? `Port ${port} is taken. Is the Undertitle app running? Quit it first.` : error);
  process.exit(1);
});
server.on('listening', () => console.log(`${clock()}  listening on ws://127.0.0.1:${port}. Ctrl+C to stop.`));
server.on('connection', (socket) => {
  let last = Date.now();
  console.log(`${clock()}  connected`);
  socket.on('close', () => console.log(`${clock()}  disconnected`));
  socket.on('message', (data) => {
    const text = data.toString();
    const gap = ((Date.now() - last) / 1000).toFixed(1).padStart(5);
    last = Date.now();
    console.log(`${clock()}  +${gap}s  ${text}`);
    let frame = {};
    try {
      frame = JSON.parse(text);
    } catch {}
    if (frame.type === 'hello') socket.send(JSON.stringify({ type: 'welcome', protocol: 1, app: 'listen-script' }));
    if (frame.type === 'ping') socket.send(JSON.stringify({ type: 'pong' }));
  });
});
