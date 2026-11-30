export default async ({ convert, expect, expectKeeps }) => {
    // WP source: a footnote reference that is already superscript gets no second <sup>.
    {
        const r = await convert('wp', '<article><div class="entry-content"><p>Mot<sup><a href="#_ftn1" name="_ftnref1">[1]</a></sup> hai<a href="#_ftn2" name="_ftnref2">[2]</a>.</p></div></article>');
        expect(!/<sup><sup>/.test(r.out), 'WP mode: footnote bị bọc 2 lớp <sup>');
        expect(/<sup><a href="#_ftn2"/.test(r.out), 'WP mode: footnote chưa có <sup> phải được bọc');
    }
};
