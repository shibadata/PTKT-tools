/**
 * Download-path regression suite for tools/convert2wp.html
 *
 *   node tests/convert2wp-download.test.mjs
 *
 * Image downloading is governed by CORS, which cannot be exercised against a
 * single origin. Two local servers stand in: one serves the tool page, the other
 * serves images both with and without Access-Control-Allow-Origin. The
 * third-party proxy is intercepted and answered locally, so this proves our
 * fallback chain — not the proxy's own API.
 */
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const HERE = dirname(fileURLToPath(import.meta.url));
const TOOL = readFileSync(resolve(HERE, '..', 'tools', 'convert2wp.html'));

let chromium, launchOpts = {};
try {
    ({ chromium } = await import('playwright'));
} catch {
    ({ chromium } = await import('/opt/node22/lib/node_modules/playwright/index.mjs'));
}
if (process.env.CHROMIUM_PATH) launchOpts.executablePath = process.env.CHROMIUM_PATH;

const browser = await chromium.launch(launchOpts);

// Build the fixtures with Chromium itself so no binary blobs live in the repo.
const IMG = await (async () => {
    const p = await browser.newPage();
    const made = await p.evaluate(async () => {
        const c = document.createElement('canvas');
        c.width = 120; c.height = 80;
        const x = c.getContext('2d');
        x.fillStyle = '#c00000'; x.fillRect(0, 0, 120, 80);
        x.fillStyle = '#ffffff'; x.font = '20px sans-serif'; x.fillText('PTKT', 20, 45);
        const enc = async (t) => {
            const blob = await new Promise(r => c.toBlob(r, t, 0.92));
            const buf = new Uint8Array(await blob.arrayBuffer());
            let s = '';
            for (const b of buf) s += String.fromCharCode(b);
            return { type: blob.type, b64: btoa(s) };
        };
        return { webp: await enc('image/webp'), png: await enc('image/png'), jpg: await enc('image/jpeg') };
    });
    await p.close();
    const out = {};
    for (const [k, v] of Object.entries(made)) out[k] = [Buffer.from(v.b64, 'base64'), v.type];
    return out;
})();

const appSrv = createServer((q, s) => {
    s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    s.end(TOOL);
}).listen(0);

const imgSrv = createServer((q, s) => {
    const m = q.url.match(/^\/(cors|nocors)\/img\.(webp|png|jpg)/);
    if (!m) { s.writeHead(404); s.end(); return; }
    const [buf, type] = IMG[m[2]];
    const h = { 'Content-Type': type, 'Content-Length': buf.length };
    if (m[1] === 'cors') h['Access-Control-Allow-Origin'] = '*';
    s.writeHead(200, h);
    s.end(buf);
}).listen(0);

const APP = 'http://127.0.0.1:' + appSrv.address().port + '/';
const IMGBASE = 'http://127.0.0.1:' + imgSrv.address().port;

const failures = [];
let checks = 0;
function expect(cond, msg) { checks++; if (!cond) failures.push(msg); }

async function attempt(imgPath, { proxyUp = false, proxyEnabled = true } = {}) {
    const ctx = await browser.newContext({ acceptDownloads: true });
    const page = await ctx.newPage();
    const events = [];
    page.on('download', d => events.push({ kind: 'download', name: d.suggestedFilename(), d }));
    ctx.on('page', () => events.push({ kind: 'popup' }));

    await page.route('https://images.weserv.nl/**', async route => {
        events.push({ kind: 'proxyHit' });
        if (!proxyUp) return route.abort();
        const [buf, type] = IMG.jpg;
        await route.fulfill({
            status: 200,
            headers: { 'Content-Type': type, 'Access-Control-Allow-Origin': '*' },
            body: buf,
        });
    });

    await page.goto(APP);
    await page.check('input[name="source"][value="wp"]');
    await page.fill('#inputText',
        '<div class="entry-content"><p>doan van du dai de vuot nguong findContentRoot cho chac chan</p>' +
        `<figure><img src="${IMGBASE}${imgPath}"/></figure></div>`);
    await page.click('#transformBtn');
    await page.waitForSelector('#imagesSection', { state: 'visible' });
    if (!proxyEnabled) {
        // Tolerate the control being absent so an older build reports failures
        // instead of crashing the run.
        const cb = await page.$('#useProxy');
        if (cb) await cb.uncheck();
    }
    await page.click('#imagesList button');

    for (let i = 0; i < 40 && !events.length; i++) await page.waitForTimeout(150);
    await page.waitForTimeout(400);

    const dl = events.find(e => e.kind === 'download');
    const res = {
        downloaded: !!dl,
        name: dl ? dl.name : '',
        popup: !!events.find(e => e.kind === 'popup'),
        proxyTried: !!events.find(e => e.kind === 'proxyHit'),
        bytes: Buffer.alloc(0),
    };
    if (dl) {
        const p = await dl.d.path();
        if (p) res.bytes = readFileSync(p);
    }
    await ctx.close();
    return res;
}

const isJpeg = b => b.slice(0, 2).toString('hex') === 'ffd8';
const isPng = b => b.slice(0, 4).toString('hex') === '89504e47';

// Host allows CORS: always a real download, never a tab.
{
    const w = await attempt('/cors/img.webp');
    expect(w.downloaded && !w.popup, 'WebP + CORS: phải tải về, không mở tab');
    expect(/\.jpg$/.test(w.name) && isJpeg(w.bytes), 'WebP phải được chuyển sang JPG, nhận: ' + w.name);
    expect(!w.proxyTried, 'WebP + CORS: không được gọi proxy khi fetch trực tiếp đã xong');

    const p = await attempt('/cors/img.png');
    expect(/\.png$/.test(p.name) && isPng(p.bytes), 'PNG phải giữ nguyên PNG, nhận: ' + p.name);
    expect(p.bytes.length === IMG.png[0].length, 'PNG phải giữ nguyên bytes gốc, không nén lại');

    const j = await attempt('/cors/img.jpg');
    expect(/\.jpg$/.test(j.name) && isJpeg(j.bytes), 'JPG phải giữ nguyên JPG, nhận: ' + j.name);
    expect(j.bytes.length === IMG.jpg[0].length, 'JPG phải giữ nguyên bytes gốc, không nén lại');
}

// Host blocks CORS: the proxy has to carry it, and the result is still JPG/PNG.
{
    const w = await attempt('/nocors/img.webp', { proxyUp: true });
    expect(w.proxyTried, 'host chặn CORS: phải thử proxy');
    expect(w.downloaded && !w.popup, 'host chặn CORS + proxy sống: phải tải về, không mở tab');
    expect(isJpeg(w.bytes), 'ảnh qua proxy phải là JPG');
}

// Proxy unreachable: fall back to the tab rather than failing silently.
{
    const r = await attempt('/nocors/img.jpg', { proxyUp: false });
    expect(r.proxyTried, 'proxy chết: vẫn phải thử trước khi bỏ cuộc');
    expect(r.popup && !r.downloaded, 'proxy chết: phải mở tab làm phương án cuối');
}

// Proxy switched off: never contact the third party at all.
{
    const r = await attempt('/nocors/img.jpg', { proxyUp: true, proxyEnabled: false });
    expect(!r.proxyTried, 'tắt proxy mà vẫn gọi bên thứ ba');
    expect(r.popup && !r.downloaded, 'tắt proxy + host chặn CORS: phải mở tab');
}

await browser.close();
appSrv.close();
imgSrv.close();

if (failures.length) {
    console.error(`FAIL — ${failures.length}/${checks} kiểm tra hỏng:\n` + failures.map(f => '  • ' + f).join('\n'));
    process.exit(1);
}
console.log(`OK — ${checks} kiểm tra đều đạt.`);
