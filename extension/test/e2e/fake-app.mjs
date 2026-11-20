// A stand-in for the Mac app: a WebSocket server on loopback that answers
// `hello` and `ping`, and records every frame per connection.
import { WebSocketServer } from 'ws';

export class FakeApp {
  /** One entry per accepted connection, oldest first. */
  connections = [];
  /** Origin headers of rejected connections. */
  rejected = [];
  port = 0;
  #server = null;

  async start() {
    this.#server = new WebSocketServer({
      host: '127.0.0.1',
      port: this.port,
      verifyClient: ({ origin }) => {
        const ok = typeof origin === 'string' && origin.startsWith('chrome-extension://');
        if (!ok) this.rejected.push(origin);
        return ok;
      },
    });
    await new Promise((resolve, reject) => this.#server.once('listening', resolve).once('error', reject));
    this.port = this.#server.address().port;
    this.#server.on('connection', (socket) => {
      const connection = { frames: [], open: true };
      this.connections.push(connection);
      socket.on('close', () => (connection.open = false));
      socket.on('message', (data, isBinary) => {
        const frame = isBinary ? { binary: true } : JSON.parse(data.toString());
        connection.frames.push(frame);
        if (frame.type === 'hello') socket.send(JSON.stringify({ type: 'welcome', protocol: 1, app: '0.1.0' }));
        if (frame.type === 'ping') socket.send(JSON.stringify({ type: 'pong' }));
      });
    });
  }

  /** Quits the app: every connection drops and the port stops listening. */
  async stop() {
    const server = this.#server;
    this.#server = null;
    if (!server) return;
    for (const client of server.clients) client.terminate();
    await new Promise((resolve) => server.close(resolve));
  }
}
