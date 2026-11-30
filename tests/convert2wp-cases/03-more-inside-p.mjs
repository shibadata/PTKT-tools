export default async ({ convert, expect, expectKeeps }) => {
    // <!--more--> inside a paragraph still becomes a more block.
    {
        const r = await convert('blogger', '<p>Mo dau.<!--more--></p><p>Phan sau.</p>');
        expect(/<!-- wp:more -->/.test(r.out), 'more nằm trong <p> không thành block wp:more');
        expect(!/<p>Mo dau\.<!--more-->/.test(r.out), 'more còn kẹt trong đoạn văn');
        expect(/1 more/.test(r.status), 'status không đếm more: ' + r.status);
    }
};
