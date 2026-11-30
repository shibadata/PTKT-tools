export default async ({ convert, expect, expectKeeps }) => {
    // WP source: internal PTKT links red without underline, external links underlined.
    const r = await convert('wp', '<article><div class="entry-content"><p>Xem <a href="https://www.phantichkinhte123.com/x.html">noi bo</a> va <a href="https://ex.org">ngoai</a>.</p></div></article>');
    expect(/<a href="https:\/\/www\.phantichkinhte123\.com\/x\.html" style="color: #C00000; text-decoration: none">/.test(r.out), 'link PTKT phải đỏ, không gạch chân');
    expect(/<a href="https:\/\/ex\.org" style="text-decoration: underline">/.test(r.out), 'link ngoài phải gạch chân');
};
