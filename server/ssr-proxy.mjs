import puppeteer from 'puppeteer-core';
import { WebSocketServer } from 'ws';
import express from 'express';
import { createServer } from 'http';

const PORT = 3420;
const CHROME_PATH = '/usr/bin/chromium-browser';

async function main() {
  const app = express();
  const server = createServer(app);
  const wss = new WebSocketServer({ server });

  app.use(express.static('dist'));

  app.get('/api/status', (req, res) => {
    res.json({ status: 'ok', mode: 'ssr-proxy', chrome: CHROME_PATH });
  });

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--disable-software-rasterizer'],
  });

  console.log('Browser launched');

  wss.on('connection', async (ws) => {
    console.log('Client connected to SSR');
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });

    // Navigate to the app
    await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle0' });
    await page.waitForSelector('canvas');
    await page.waitForTimeout(1000);

    // Click launch button to start experience
    const launchBtn = await page.$('#enter-btn');
    if (launchBtn) await launchBtn.click();
    await page.waitForTimeout(500);

    let rendering = true;

    const renderLoop = async () => {
      if (!rendering) return;
      try {
        const screenshot = await page.screenshot({ type: 'jpeg', quality: 70, encoding: 'base64' });
        ws.send(JSON.stringify({ type: 'frame', data: screenshot }));
      } catch (e) {
        console.error('Render error:', e.message);
      }
      setTimeout(renderLoop, 33); // ~30fps
    };
    renderLoop();

    ws.on('message', async (data) => {
      try {
        const msg = JSON.parse(data.toString());
        if (msg.type === 'preset' && msg.value) {
          const btn = await page.$(`[data-preset="${msg.value}"]`);
          if (btn) await btn.click();
        }
        if (msg.type === 'click') {
          await page.mouse.click(msg.x * 1280, msg.y * 720);
        }
        if (msg.type === 'quality' && msg.value) {
          const btn = await page.$(`[data-quality="${msg.value}"]`);
          if (btn) await btn.click();
        }
      } catch (e) {
        // ignore parse errors
      }
    });

    ws.on('close', async () => {
      rendering = false;
      await page.close();
      console.log('Client disconnected');
    });
  });

  server.listen(PORT, () => {
    console.log(`SSR Proxy running on http://localhost:${PORT}`);
    console.log(`WebSocket: ws://localhost:${PORT}`);
  });
}

main().catch(console.error);
