/**
 * Regression suite for tools/convert2wp.html
 *
 * Drives the real page in Chromium, because the converter is DOM code that
 * only behaves correctly in a browser.
 *
 *   npm i -D playwright && npx playwright install chromium
 *   node tests/convert2wp.test.mjs
 *
 * Exits non-zero on the first failing expectation set.
 */
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const PAGE = 'file://' + resolve(HERE, '..', 'tools', 'convert2wp.html');

let chromium, launchOpts = {};
try {
    ({ chromium } = await import('playwright'));
} catch {
    // Fall back to a globally installed playwright (CI images often have one).
    ({ chromium } = await import('/opt/node22/lib/node_modules/playwright/index.mjs'));
}
if (process.env.CHROMIUM_PATH) launchOpts.executablePath = process.env.CHROMIUM_PATH;

const browser = await chromium.launch(launchOpts);
const page = await browser.newPage();

async function convert(source, html, sourceUrl) {
    await page.goto(PAGE);
    await page.check(`input[name="source"][value="${source}"]`);
    await page.fill('#inputText', html);
    if (sourceUrl) await page.fill('#sourceUrl', sourceUrl);
    await page.click('#transformBtn');
    return {
        out: await page.inputValue('#outputText'),
        status: await page.textContent('#statusMessage'),
        cls: (await page.getAttribute('#statusMessage', 'class')) || '',
    };
}

const failures = [];
let checks = 0;
function expect(cond, msg) {
    checks++;
    if (!cond) failures.push(msg);
}
function expectKeeps(res, needles, label) {
    needles.forEach(n => expect(res.out.includes(n), `${label}: mất nội dung "${n}"`));
}

/* ------------------------------------------------------------------ *
 * Blogger → WordPress
 * ------------------------------------------------------------------ */

// Images must be centred, not left at WordPress' default alignment.
{
    const r = await convert('blogger', `
        <div class="separator" style="clear: both; text-align: center;">
          <img src="https://blogger.googleusercontent.com/img/x.jpg=w640-h360" alt="Bieu do"/>
        </div>
        <figure><img src="https://e.com/plain.png" alt="p"/><figcaption>Chu thich</figcaption></figure>`);
    const imgs = r.out.match(/<!-- wp:image[^>]*-->/g) || [];
    expect(imgs.length === 2, `ảnh: mong 2 block, có ${imgs.length}`);
    imgs.forEach(t => expect(t.includes('"align":"center"'), 'ảnh không canh giữa: ' + t));
    expect((r.out.match(/aligncenter/g) || []).length === 2, 'thiếu class aligncenter');
    // A float still wins over the centred default.
    const f = await convert('blogger',
        '<div class="separator" style="text-align:center"><img src="https://e.com/f.png" style="float: left"/></div>');
    expect(/"align":"left"/.test(f.out), 'float:left phải giữ căn trái');
}

// Every Blogger font instruction must be gone; emphasis must survive as tags.
{
    const r = await convert('blogger', `
        <p style="text-align: justify;"><span style="font-family: Georgia; font-size: 13.5pt; line-height: 115%; color: #333333;">Co mau va font.</span></p>
        <p><span style="font-family: Arial; font-size: medium;">Chi co font.</span></p>
        <p><font face="Verdana" size="4" color="#c00000">The font co color.</font></p>
        <p><span style="font-weight: 700; font-family: Times;">Bold bang CSS.</span></p>
        <p><span style="font-style: italic; font-family: Times;">Italic bang CSS.</span></p>`);
    const leaked = r.out.split('\n').filter(l => /font-family|font-size|line-height|<font|Georgia|Verdana|Arial|Times/i.test(l));
    expect(leaked.length === 0, 'còn sót chỉ dẫn font:\n' + leaked.join('\n'));
    expect(/<strong>Bold bang CSS\.<\/strong>/.test(r.out), 'font-weight không thành <strong>');
    expect(/<em>Italic bang CSS\.<\/em>/.test(r.out), 'font-style không thành <em>');
    expect(/color: #c00000/i.test(r.out), 'mất color của <font>');
    expect(/color: #333333/i.test(r.out), 'mất color của span');
}

// Block attributes must match what core/paragraph and core/heading regenerate,
// otherwise WordPress demands "Attempt Recovery" and eats the block.
{
    const r = await convert('blogger', `
        <h1 style="text-align: center;"><span style="font-size: 36px;">Tieu de</span></h1>
        <p style="text-align: justify;">Doan justify.</p>
        <p style="text-align: center;">Doan center.</p>`);
    expect(!/style":\{"typography":\{"textAlign/.test(r.out), 'vẫn dùng style.typography.textAlign (gây lỗi Recover)');
    expect(/<!-- wp:heading \{"textAlign":"center","style":\{"typography":\{"fontSize":"36px"\}\}\} -->/.test(r.out),
        'attrs heading H1→36px sai');
    expect(/<h2 class="wp-block-heading has-text-align-center" style="font-size:36px">/.test(r.out), 'markup H1 sai');
    expect(/<!-- wp:paragraph \{"align":"justify"\} -->\n<p class="has-text-align-justify">/.test(r.out), 'đoạn justify sai attrs');
    expect(/<!-- wp:paragraph \{"align":"center"\} -->\n<p class="has-text-align-center">/.test(r.out), 'đoạn center sai attrs');
}

// Structures the walker used to have no branch for, and therefore discarded.
{
    const cases = [
        ['h4–h6', '<h4>MUC H4</h4><h5>MUC H5</h5><h6>MUC H6</h6>', ['MUC H4', 'MUC H5', 'MUC H6']],
        ['nội dung trong <div>',
         '<div><h2>TIEU DE</h2><ul><li>MUC LIST</li></ul><blockquote><p>TRICH DAN</p></blockquote><div><p>P LONG</p></div></div>',
         ['TIEU DE', 'MUC LIST', 'TRICH DAN', 'P LONG']],
        ['bảng thường', '<table><tbody><tr><td>O MOT</td><td>O HAI</td></tr></tbody></table>', ['O MOT', 'O HAI']],
        ['chữ + ảnh cùng đoạn', '<p>CHU KEM ANH <img src="https://e.com/a.png"/></p>', ['CHU KEM ANH', 'a.png']],
        ['nhiều ảnh một đoạn', '<p><img src="https://e.com/one.png"/><img src="https://e.com/two.png"/></p>', ['one.png', 'two.png']],
        ['<a> độc lập', '<a href="https://e.com">LINK DOC LAP</a>', ['LINK DOC LAP']],
        ['chữ trần giữa các block', '<p>mot</p>CHU TRAN<p>hai</p>', ['CHU TRAN']],
        ['tag lạ', '<marquee>NOI DUNG TAG LA</marquee>', ['NOI DUNG TAG LA']],
    ];
    for (const [label, input, needles] of cases) {
        expectKeeps(await convert('blogger', input), needles, label);
    }
}

// Paths that must not regress while the above are fixed.
{
    const r = await convert('blogger', `
        <p style="text-align: justify;"><b><span style="font-size: large;">Promote thanh H2</span></b></p>
        <p style="text-align: justify;"><b>Bold ngan</b></p>
        <blockquote><blockquote><p>Thut le hai cap.</p></blockquote></blockquote>
        <table class="tr-caption-container" style="float: left;"><tbody>
          <tr><td><img src="https://b.googleusercontent.com/y.jpg=w400"/></td></tr>
          <tr><td class="tr-caption">Chu thich bang</td></tr></tbody></table>
        <div class="endnote-list"><p><a name="_ftn1" href="#_ftnref1">[1]</a> Chu thich cuoi bai.</p></div>
        <!--more--><hr/><ul><li>Muc danh sach</li></ul>`);
    expect(/<!-- wp:heading -->\n<h2 class="wp-block-heading"><strong>Promote thanh H2/.test(r.out), 'mất promote bold+font-size → H2');
    expect(/has-medium-font-size/.test(r.out), 'mất font-size medium cho bold ngắn');
    expect(/padding-left:80px/.test(r.out), 'mất thụt lề blockquote lồng 2 cấp');
    expect(/"align":"left"/.test(r.out), 'ảnh tr-caption float:left phải giữ trái');
    expectKeeps(r, ['Chu thich bang', 'Chu thich cuoi bai', 'Muc danh sach'], 'giữ nguyên');
    expect(/wp:more/.test(r.out), 'mất block more');
    expect(/wp:separator/.test(r.out), 'mất separator');
}

// Values from the input must be escaped, or they break the attribute.
{
    const r = await convert('blogger',
        `<div class="separator" style="text-align:center"><img src="https://e.com/x.png?a=1&b=2" alt='Anh "kep"'/></div>`);
    expect(/alt="Anh &quot;kep&quot;"/.test(r.out), 'alt chứa dấu " không được escape');
    expect(/src="https:\/\/e\.com\/x\.png\?a=1&amp;b=2"/.test(r.out), 'src chứa & không được escape');
}

// The endnote reference unwrap must not tear open surrounding spans.
{
    const r = await convert('blogger',
        '<div class="endnote-list"><p><a name="_ftn1" href="#_ftnref1">[1]</a> <span style="color: #c00000">DO</span> va thuong.</p></div>');
    expect(/<span style="color: #c00000">DO<\/span> va thuong\./.test(r.out), 'span màu trong endnote bị hở thẻ');
}

/* ------------------------------------------------------------------ *
 * WordPress → WordPress
 * ------------------------------------------------------------------ */

// An image caption must come out as a valid centred paragraph. An invalid one
// is what triggered "Attempt Recovery" and silently dropped the caption.
{
    const r = await convert('wp', `
        <article><div class="entry-content">
        <h1>Tieu de goc</h1>
        <p style="text-align: justify;">Doan mo dau.</p>
        <figure class="wp-block-image">
          <img src="https://src.example/wp-content/uploads/anh.jpg?resize=768" alt="anh"/>
          <figcaption class="wp-element-caption">Nguon: IMF, thang 1/2024</figcaption>
        </figure>
        <figure><iframe src="https://www.youtube.com/embed/ABC123xyz"></iframe></figure>
        <table><tbody><tr><td>O MOT</td><td>O HAI</td></tr></tbody></table>
        <h2>Muc con</h2></div></article>`, 'https://src.example/bai-viet');
    expect(/<!-- wp:paragraph \{"align":"center"\} -->\n<p class="has-text-align-center">/.test(r.out),
        'caption không phải paragraph center hợp lệ');
    expectKeeps(r, ['IMF, thang 1/2024', 'ABC123xyz', 'O MOT', 'O HAI'], 'WP mode');
    expect(!/style":\{"typography":\{"textAlign/.test(r.out), 'WP mode vẫn dùng style.typography.textAlign');
    expect(!/<tbody>[\s\S]*<\/p>/.test(r.out.replace(/<figure class="wp-block-table">[\s\S]*?<\/figure>/g, '')),
        'thẻ bảng lọt vào trong <p>');
    expect(/wp:table/.test(r.out), 'bảng không thành wp:table');
    expect(/wp:embed/.test(r.out), 'video trong figure không thành wp:embed');
    expect(/anh\.jpg<\/p>/.test(r.out), 'URL ảnh phải bị cắt tham số');
    expect(/src\.example/.test(r.out), 'thiếu citation block');
}

/* ------------------------------------------------------------------ *
 * Status bar
 * ------------------------------------------------------------------ */
{
    const clean = await convert('blogger', '<p>Doan binh thuong khong co gi la.</p>');
    expect(!/⚠️/.test(clean.status) && !/warning/.test(clean.cls), 'input sạch mà vẫn cảnh báo: ' + clean.status);

    const odd = await convert('blogger', '<marquee>NOI DUNG TAG LA</marquee>');
    expect(/khối lạ/.test(odd.status) && /warning/.test(odd.cls), 'không cảnh báo khối lạ: ' + odd.status);

    const dup = await convert('blogger', '<p><a name="_ftn1">a</a></p><p><a name="_ftn1">b</a></p>');
    expect(/trùng/.test(dup.status), 'không báo footnote trùng ở Blogger mode: ' + dup.status);

    const list = await convert('blogger', '<ul><li>mot</li></ul>');
    expect(/1 list/.test(list.status), 'list không được đếm: ' + list.status);

    const tbl = await convert('blogger', '<table><tr><td>o</td></tr></table>');
    expect(/1 table/.test(tbl.status), 'table không được đếm: ' + tbl.status);

    const en = await convert('blogger', '<div class="endnote-list"><p>Chu thich khong anchor</p></div>');
    expect(/wp:separator/.test(en.out), 'không nhận endnote-list qua class');
}

await browser.close();

if (failures.length) {
    console.error(`FAIL — ${failures.length}/${checks} kiểm tra hỏng:\n` + failures.map(f => '  • ' + f).join('\n'));
    process.exit(1);
}
console.log(`OK — ${checks} kiểm tra đều đạt.`);
