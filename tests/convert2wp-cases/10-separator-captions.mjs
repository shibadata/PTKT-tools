export default async ({ convert, expect }) => {
    // Images with captions inside a Blogger div.separator: each image keeps its own
    // tr-caption, and alignment is decided per image (CSS float first, then align=).
    const blocks = out => out.match(/<!-- wp:image[\s\S]*?<!-- \/wp:image -->/g) || [];
    const capOf = b => (b.match(/<figcaption class="wp-element-caption">([\s\S]*?)<\/figcaption>/) || [])[1] || '';
    const alignOf = b => (b.match(/"align":"(\w+)"/) || [])[1] || '';
    const widthOf = b => (b.match(/"width":"(\d+px)"/) || [])[1] || '';
    const capTable = (img, cap, attrs = 'align="center" style="margin-left: auto; margin-right: auto;"') =>
        `<table cellpadding="0" cellspacing="0" class="tr-caption-container" ${attrs}><tbody><tr><td style="text-align: center;">${img}</td></tr><tr><td class="tr-caption" style="text-align: center;">${cap}</td></tr></tbody></table>`;
    const bImg = (id, w, h, name) =>
        `<img data-original-height="315" data-original-width="560" height="${h}" width="${w}" src="https://blogger.googleusercontent.com/img/b/R29vZ2xl/${id}/w${w}-h${h}/${name}" style="margin-left: auto; margin-right: auto;" />`;

    // 1. Real author block: two centred tables inside a float:left span, plus a float:left table.
    {
        const r = await convert('blogger',
            '<div class="separator" style="clear: both; text-align: center;"><span style="clear: left; float: left; font-family: verdana; font-size: small; margin-bottom: 1em; margin-right: 1em;">' +
            capTable(bImg('AAA', 130, 73, 'Kerstin%20Enflo.jpg'), 'Kerstin Enflo') +
            capTable(bImg('BBB', 129, 73, 'image.jpeg'), 'William Skoglund') +
            capTable(`<a href="https://blogger.googleusercontent.com/img/b/R29vZ2xl/AAA/s960/Kerstin%20Enflo.jpg" style="clear: left; margin-bottom: 1em;">${bImg('CCC', 135, 77, 'image.jpeg')}</a>`, 'Jakob Molinder', 'style="float: left;"') +
            '</span></div>');
        const b = blocks(r.out);
        expect(b.length === 3, `mẫu tác giả: mong 3 ảnh, có ${b.length}`);
        const want = [['AAA', 'Kerstin Enflo', '130px'], ['BBB', 'William Skoglund', '129px'], ['CCC', 'Jakob Molinder', '135px']];
        want.forEach(([id, cap, w], i) => {
            const x = b[i] || '';
            expect(x.includes(`/${id}/s16000/`), `mẫu tác giả ảnh ${i + 1}: sai thứ tự hoặc chưa đổi /s16000/`);
            expect(capOf(x) === cap, `mẫu tác giả ảnh ${i + 1}: caption "${capOf(x)}" thay vì "${cap}"`);
            expect(alignOf(x) === 'left' && x.includes('alignleft'), `mẫu tác giả ảnh ${i + 1}: phải căn trái`);
            expect(widthOf(x) === w, `mẫu tác giả ảnh ${i + 1}: width ${widthOf(x)} thay vì ${w}`);
        });
        expect(/3 image/.test(r.status), 'mẫu tác giả: status phải đếm 3 image: ' + r.status);
    }

    // 2. One large captioned image in a separator, no float: centred, capped at 840px, caption kept.
    {
        const r = await convert('blogger', '<div class="separator" style="clear: both; text-align: center;">' +
            capTable('<img data-original-height="1080" data-original-width="1920" height="360" width="640" src="https://blogger.googleusercontent.com/img/b/R29vZ2xl/BIG/w640-h360/chart.png" />', 'Bieu do lon') + '</div>');
        const b = blocks(r.out);
        expect(b.length === 1 && alignOf(b[0]) === 'center', '1 ảnh lớn có caption: phải căn giữa');
        expect(widthOf(b[0] || '') === '840px', '1 ảnh lớn có caption: phải rộng 840px');
        expect(capOf(b[0] || '') === 'Bieu do lon', '1 ảnh lớn có caption: mất caption');
    }

    // 3. One captioned table floated right.
    {
        const r = await convert('blogger', '<div class="separator" style="clear: both; text-align: center;">' +
            capTable(bImg('RRR', 150, 100, 'r.jpg'), 'Ben phai', 'style="float: right;"') + '</div>');
        const b = blocks(r.out);
        expect(b.length === 1 && alignOf(b[0]) === 'right' && capOf(b[0]) === 'Ben phai', '1 ảnh float phải: phải căn phải, giữ caption');
    }

    // 4. Two centred captioned images: each keeps its own caption, in order.
    {
        const r = await convert('blogger', '<div class="separator" style="clear: both; text-align: center;">' +
            capTable(bImg('C1', 150, 100, 'a.jpg'), 'Anh A') + capTable(bImg('C2', 150, 100, 'b.jpg'), 'Anh B') + '</div>');
        const b = blocks(r.out);
        expect(b.length === 2, `2 ảnh căn giữa: mong 2 ảnh, có ${b.length}`);
        expect(capOf(b[0] || '') === 'Anh A' && capOf(b[1] || '') === 'Anh B', '2 ảnh căn giữa: caption bị đảo hoặc mất');
        expect(b.every(x => alignOf(x) === 'center'), '2 ảnh căn giữa: phải căn giữa cả hai');
    }

    // 5. CSS float beats align= on the same element and on an inner table.
    {
        const same = await convert('blogger', '<div class="separator" style="text-align:center"><img align="left" style="float: right" width="150" src="https://e.com/a.png"/></div>');
        expect(alignOf(blocks(same.out)[0] || '') === 'right', 'float:right phải thắng align="left" trên cùng thẻ');
        const wrap = await convert('blogger', '<div class="separator" style="text-align:center"><span style="float: right">' +
            capTable('<img width="150" src="https://e.com/b.png"/>', 'Cap', 'align="left"') + '</span></div>');
        expect(alignOf(blocks(wrap.out)[0] || '') === 'right', 'wrapper float:right phải thắng bảng align="left"');
        const attr = await convert('blogger', '<div class="separator" style="text-align:center"><img align="right" width="150" src="https://e.com/c.png"/></div>');
        expect(alignOf(blocks(attr.out)[0] || '') === 'right', 'không có float thì align="right" phải được dùng');
        const left = await convert('blogger', '<div class="separator" style="text-align:left"><img width="150" src="https://e.com/d.png"/></div>');
        expect(alignOf(blocks(left.out)[0] || '') === 'left', 'separator text-align:left phải giữ căn trái');
    }

    // 6. Captioned table + plain image + loose figcaption: the plain (last) image keeps the figcaption.
    {
        const r = await convert('blogger', '<div class="separator" style="clear: both; text-align: center;">' +
            capTable(bImg('T1', 150, 100, 'a.jpg'), 'Tac gia') +
            '<img width="150" src="https://e.com/b.png"/><figcaption>Nguon anh B</figcaption></div>');
        const b = blocks(r.out);
        expect(capOf(b[0] || '') === 'Tac gia' && capOf(b[1] || '') === 'Nguon anh B', 'bảng caption + figcaption rời: phải giữ cả hai caption');
        const only = await convert('blogger', '<div class="separator" style="text-align:center"><img width="150" src="https://e.com/1.png"/><img width="150" src="https://e.com/2.png"/><figcaption>Chung</figcaption></div>');
        const o = blocks(only.out);
        expect(capOf(o[0] || '') === '' && capOf(o[1] || '') === 'Chung', 'figcaption rời: vẫn vào ảnh cuối như cũ');
    }

    // 7. Formatting inside the caption survives; empty or &nbsp;-only caption cells give no figcaption.
    {
        const r = await convert('blogger', '<div class="separator" style="text-align:center">' +
            capTable(bImg('F1', 150, 100, 'a.jpg'), '<i>A &amp; B</i> <a href="https://ex.org/src">Nguon</a>') +
            capTable(bImg('F2', 150, 100, 'b.jpg'), '&nbsp;') +
            capTable(bImg('F3', 150, 100, 'c.jpg'), '<span> </span>') + '</div>');
        const b = blocks(r.out);
        const c0 = capOf(b[0] || '');
        expect(/<(i|em)>A &amp; B<\/(i|em)>/.test(c0) && /<a href="https:\/\/ex\.org\/src"[^>]*>Nguon<\/a>/.test(c0), 'caption mất in nghiêng, &amp; hoặc link: ' + c0);
        expect(!/figcaption/.test(b[1] || '') && !/figcaption/.test(b[2] || ''), 'caption rỗng hoặc &nbsp; không được sinh figcaption');
    }

    // 8. Separator holding a video and an image stays a single embed (unchanged behaviour).
    {
        const r = await convert('blogger', '<div class="separator" style="clear: both; text-align: center;"><iframe src="https://www.youtube.com/embed/abc123"></iframe><img width="150" src="https://e.com/v.png"/></div>');
        expect(/wp:embed/.test(r.out) && !/wp:image/.test(r.out), 'separator có video: vẫn ra một wp:embed như cũ');
    }

    // 9. Small-image boundary: 200px keeps its shown width, 201px goes through the normal sizing.
    {
        const r = await convert('blogger', '<div class="separator" style="text-align:center">' +
            capTable(bImg('W1', 200, 112, 'a.jpg'), 'Hai tram') + capTable(bImg('W2', 201, 113, 'b.jpg'), 'Hai tram mot') + '</div>');
        const b = blocks(r.out);
        expect(widthOf(b[0] || '') === '200px', 'ảnh 200px phải giữ cỡ hiển thị');
        expect(widthOf(b[1] || '') === '560px', 'ảnh 201px phải theo cỡ gốc (560px)');
        expect(capOf(b[0] || '') === 'Hai tram' && capOf(b[1] || '') === 'Hai tram mot', 'ranh giới cỡ ảnh: mất caption');
    }
};
