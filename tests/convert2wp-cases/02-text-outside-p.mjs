export default async ({ convert, expect, expectKeeps }) => {
    // Plain text + <br> outside <p>: one paragraph per <br><br> block, not one per node.
    {
        const r = await convert('blogger', 'Cau dau co <b>dam</b> va <a href="https://x.com">link</a> tiep.<br /><br />Doan hai.');
        const paras = (r.out.match(/<!-- wp:paragraph/g) || []).length;
        expect(paras === 2, `chữ trơn + <br><br>: mong 2 đoạn, có ${paras}`);
        expect(/Cau dau co <strong>dam<\/strong> va <a href="https:\/\/x\.com">link<\/a> tiep\./.test(r.out), 'chữ trơn: câu đầu bị cắt vụn');
    }
};
