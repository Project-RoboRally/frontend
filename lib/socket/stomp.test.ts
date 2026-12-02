import { afterEach, beforeEach, expect, test, vi } from 'vitest';

vi.mock('@/lib/username', () => ({ getToken: () => 'token' }));

import { connectStomp } from './stomp';

/**
 * A fake WebSocket so the test controls what the server sends and when.
 *
 * @author Nicoleta
 */
class FakeSocket {
  static last: FakeSocket;
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: (() => void) | null = null;
  sent: string[] = [];

  constructor() {
    FakeSocket.last = this;
  }
  send(frame: string) {
    this.sent.push(frame);
  }
  close() {}
  serverSends(data: string) {
    this.onmessage?.({ data });
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('WebSocket', FakeSocket);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function connect() {
  const changes: boolean[] = [];
  const connection = connectStomp(
    () => {},
    (connected) => changes.push(connected),
  );
  FakeSocket.last.onopen?.();
  FakeSocket.last.serverSends('CONNECTED\nheart-beat:4000,4000\n\n\0');
  return { changes, connection };
}

test('reports connected once the server accepts the connection', () => {
  const { changes } = connect();
  expect(changes).toEqual([true]);
});

test('asks the server for heartbeats', () => {
  connect();
  expect(FakeSocket.last.sent[0]).toContain('heart-beat:4000,4000');
});

test('reports a drop when the server is silent for 8 seconds', () => {
  const { changes } = connect();
  vi.advanceTimersByTime(8000);
  expect(changes).toEqual([true, false]);
});

test('server heartbeats keep the connection alive', () => {
  const { changes } = connect();
  for (let i = 0; i < 5; i++) {
    vi.advanceTimersByTime(4000);
    FakeSocket.last.serverSends('\n');
  }
  expect(changes).toEqual([true]);
});

test('reconnects after a drop', () => {
  const { changes } = connect();
  const dead = FakeSocket.last;
  vi.advanceTimersByTime(8000 + 1000);
  expect(FakeSocket.last).not.toBe(dead);
  FakeSocket.last.onopen?.();
  FakeSocket.last.serverSends('CONNECTED\n\n\0');
  expect(changes).toEqual([true, false, true]);
});

test('closing it ourselves is not reported as a drop', () => {
  const { changes, connection } = connect();
  connection.close();
  vi.advanceTimersByTime(20000);
  expect(changes).toEqual([true]);
});
