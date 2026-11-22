import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from '../src/app.js';

async function comServidor(fn: (base: string) => Promise<void>) {
  const servidor = createApp().listen(0);
  const { port } = servidor.address() as AddressInfo;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    servidor.closeAllConnections?.();
    servidor.close();
  }
}

test('GET /health responde 200 com status ok', async () => {
  await comServidor(async (base) => {
    const res = await fetch(`${base}/health`);
    assert.equal(res.status, 200);
    const corpo = await res.json();
    assert.equal(corpo.status, 'ok');
  });
});

test('rota inexistente responde 404 em JSON', async () => {
  await comServidor(async (base) => {
    const res = await fetch(`${base}/nao-existe`);
    assert.equal(res.status, 404);
    const corpo = await res.json();
    assert.equal(corpo.erro, 'Rota não encontrada');
  });
});
