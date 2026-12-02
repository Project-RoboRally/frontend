/**
 * Minimal STOMP 1.2 client over a native WebSocket. Supports connecting,
 * subscribing and sending small JSON messages. Reconnects by
 * itself when the connection drops, so subscribe inside onConnect: it runs
 * again on every new connection.
 *
 * @author Elias, Nicoleta
 */
import { getToken } from '@/lib/username';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080';
// Spring's SockJS endpoint also accepts raw websockets on /ws/websocket.
const SOCKET_URL = `${API_URL.replace(/^http/, 'ws')}/ws/websocket`;
// The wait before reconnecting doubles after each failed try, up to the max.
const RETRY_DELAY_MS = 1000;
const MAX_RETRY_DELAY_MS = 10000;
// Must match WebSocketConfig.HEARTBEAT_MS on the backend. Two missed server
// heartbeats in a row mean the connection is dead.
const HEARTBEAT_MS = 4000;
const SILENCE_LIMIT_MS = 2 * HEARTBEAT_MS;

type Handler = (body: unknown) => void;

export type StompConnection = {
  subscribe: (destination: string, handler: Handler) => void;
  send: (destination: string, body?: unknown) => void;
  close: () => void;
};

export function connectStomp(
  onConnect: (connection: StompConnection) => void,
  onConnectedChange?: (connected: boolean) => void,
): StompConnection {
  const handlers = new Map<string, Handler>();
  const pending: string[] = [];
  let socket: WebSocket;
  let connected = false;
  let closedByUs = false;
  let retryDelay = RETRY_DELAY_MS;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let heartbeatTimer: ReturnType<typeof setInterval> | undefined;
  let silenceTimer: ReturnType<typeof setTimeout> | undefined;
  let nextId = 0;

  function send(command: string, headers: Record<string, string>, body = '') {
    const headerLines = Object.entries(headers).map(([key, value]) => `${key}:${value}`);
    const frame = [command, ...headerLines, '', body].join('\n') + '\0';
    if (connected) {
      socket.send(frame);
    } else {
      pending.push(frame);
    }
  }

  const connection: StompConnection = {
    subscribe(destination, handler) {
      const id = `sub-${nextId++}`;
      handlers.set(id, handler);
      send('SUBSCRIBE', { id, destination });
    },
    send(destination, body = {}) {
      send('SEND', { destination, 'content-type': 'application/json' }, JSON.stringify(body));
    },
    close() {
      closedByUs = true;
      clearTimeout(retryTimer);
      dropped();
    },
  };

  // Called when the server has been silent too long, so the connection
  // counts as dead even if the browser has not noticed yet.
  function resetSilenceTimer() {
    clearTimeout(silenceTimer);
    silenceTimer = setTimeout(dropped, SILENCE_LIMIT_MS);
  };

  // The server forgets a closed connection's subscriptions, so drop ours too;
  // onConnect subscribes again once the new connection is up.
  function dropped() {
    clearInterval(heartbeatTimer);
    clearTimeout(silenceTimer);
    connected = false;
    pending.length = 0;
    handlers.clear();
    // A dead connection can take minutes to fire onclose, so stop listening
    // to it and close it ourselves.
    socket.onclose = null;
    socket.onmessage = null;
    socket.close();
    if (closedByUs) {
      return;
    }
    onConnectedChange?.(false);
    retryTimer = setTimeout(open, retryDelay);
    retryDelay = Math.min(retryDelay * 2, MAX_RETRY_DELAY_MS);
  };

  function open() {
    socket = new WebSocket(SOCKET_URL);
    // Also covers a new connection that never answers.
    resetSilenceTimer();

    socket.onopen = () => {
      // The backend only accepts the connection with a valid session token.
      const token = getToken();
      const auth = token ? `Authorization:Bearer ${token}\n` : '';
      socket.send(
        `CONNECT\naccept-version:1.2\nheart-beat:${HEARTBEAT_MS},${HEARTBEAT_MS}\n${auth}\n\0`,
      );
    };

    socket.onmessage = (event: MessageEvent<string>) => {
      // Any frame, heartbeats included, proves the connection is alive.
      resetSilenceTimer();
      for (const raw of event.data.split('\0')) {
        const frame = raw.replace(/^\n+/, '');
        if (!frame) {
          continue;
        }

        const headerEnd = frame.indexOf('\n\n');
        const head = headerEnd === -1 ? frame : frame.slice(0, headerEnd);
        const body = headerEnd === -1 ? '' : frame.slice(headerEnd + 2);
        const [command, ...headerLines] = head.split('\n');
        const headers = Object.fromEntries(
          headerLines.map((line) => {
            const separator = line.indexOf(':');
            return [line.slice(0, separator), line.slice(separator + 1)];
          }),
        );

        if (command === 'CONNECTED') {
          connected = true;
          retryDelay = RETRY_DELAY_MS;
          pending.splice(0).forEach((queued) => socket.send(queued));
          heartbeatTimer = setInterval(() => socket.send('\n'), HEARTBEAT_MS);
          onConnectedChange?.(true);
          onConnect(connection);
        } else if (command === 'MESSAGE') {
          handlers.get(headers.subscription)?.(body ? JSON.parse(body) : null);
        } else if (command === 'ERROR') {
          console.error('STOMP error:', headers.message ?? body);
        }
      }
    };

    socket.onclose = dropped;
  }

  open();
  return connection;
}
