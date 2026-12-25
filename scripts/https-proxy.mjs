import http from 'node:http';
import https from 'node:https';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HTTPS_PORT = Number(process.env.HTTPS_PORT ?? 5443);
const UPSTREAM_PORT = Number(process.env.UPSTREAM_PORT ?? 5173);
const UPSTREAM_HOST = '127.0.0.1';
const key = readFileSync(resolve(ROOT, 'output', 'cam-key.pem'));
const cert = readFileSync(resolve(ROOT, 'output', 'cam-cert.pem'));
const server = https.createServer({ key, cert }, (req, res) => {
  const proxyReq = http.request(
    {
      hostname: UPSTREAM_HOST,
      port: UPSTREAM_PORT,
      path: req.url,
      method: req.method,
      headers: { ...req.headers, host: req.headers.host || `localhost:${UPSTREAM_PORT}` },
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode ?? 200, proxyRes.headers);
      proxyRes.pipe(res);
    }
  );
  proxyReq.on('error', (err) => {
    res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`Bad Gateway: ${err.message}`);
  });
  req.pipe(proxyReq);
});
server.on('upgrade', (req, socket, head) => {
  const proxyReq = http.request({
    hostname: UPSTREAM_HOST,
    port: UPSTREAM_PORT,
    path: req.url,
    method: req.method,
    headers: { ...req.headers, host: req.headers.host || `localhost:${UPSTREAM_PORT}` },
  });
  proxyReq.on('upgrade', (proxyRes, proxySocket, proxyHead) => {
    socket.write('HTTP/1.1 101 Switching Protocols\r\n');
    for (const [k, v] of Object.entries(proxyRes.headers)) {
      if (v !== undefined) socket.write(`${k}: ${v}\r\n`);
    }
    socket.write('\r\n');
    if (proxyHead.length) socket.write(proxyHead);
    if (head.length) proxySocket.write(head);
    proxySocket.pipe(socket);
    socket.pipe(proxySocket);
  });
  proxyReq.on('error', () => socket.destroy());
  proxyReq.end();
});
server.listen(HTTPS_PORT, '0.0.0.0', () => {
  console.log(`HTTPS proxy listening on https://0.0.0.0:${HTTPS_PORT} -> http://${UPSTREAM_HOST}:${UPSTREAM_PORT}`);
});
