const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const rootDir = __dirname;
const standaloneDir = path.join(rootDir, '.next', 'standalone');
const standaloneServer = path.join(standaloneDir, 'server.js');

function ensureStaticAssetsCopied() {
  try {
    const staticSrc = path.join(rootDir, '.next', 'static');
    const staticDest = path.join(standaloneDir, '.next', 'static');

    if (fs.existsSync(staticSrc) && !fs.existsSync(staticDest)) {
      fs.mkdirSync(path.dirname(staticDest), { recursive: true });
      fs.cpSync(staticSrc, staticDest, { recursive: true });
    }

    const publicSrc = path.join(rootDir, 'public');
    const publicDest = path.join(standaloneDir, 'public');
    if (fs.existsSync(publicSrc) && !fs.existsSync(publicDest)) {
      fs.cpSync(publicSrc, publicDest, { recursive: true });
    }
  } catch {
    // Static assets are already copied at build time; ignore read-only runtime FS
  }
}

if (fs.existsSync(standaloneServer)) {
  ensureStaticAssetsCopied();
  require(standaloneServer);
} else {
  const next = require('next');
  const port = parseInt(process.env.PORT || '3000', 10) || 3000;
  const hostname = process.env.HOSTNAME || '0.0.0.0';

  const app = next({
    dev: false,
    dir: rootDir,
    hostname,
    port,
  });

  const handle = app.getRequestHandler();

  app
    .prepare()
    .then(() => {
      http
        .createServer((req, res) => {
          handle(req, res);
        })
        .listen(port, hostname, () => {
          console.log(`Server listening on http://${hostname}:${port}`);
        });
    })
    .catch((err) => {
      console.error('Failed to start Next.js server:', err);
      process.exit(1);
    });
}
