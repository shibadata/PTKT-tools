export default async ({ convert, expect, expectKeeps }) => {
    // Nested lists: no repeated items, nested list as an inner list block.
    {
        const r = await convert('blogger', '<ul><li>Muc A<ul><li>Muc B</li></ul></li><li>Muc C</li></ul>');
        expect((r.out.match(/Muc B/g) || []).length === 1, 'list lồng: mục con bị lặp');
        expect(/<li>Muc A<!-- wp:list -->\n<ul class="wp-block-list">/.test(r.out), 'list lồng: list con không thành inner block');
        const w = await convert('wp', '<article><div class="entry-content"><ul><li>Muc A<ul><li>Muc B</li></ul></li></ul></div></article>');
        expect(!/<span[^>]*>[^<]*<ul/.test(w.out), 'WP mode: list con nằm trong <span>');
        expect((w.out.match(/Muc B/g) || []).length === 1, 'WP mode: list lồng mất hoặc lặp mục con');
    }
};
