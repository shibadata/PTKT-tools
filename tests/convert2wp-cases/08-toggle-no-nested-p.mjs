export default async ({ convert, expect, expectKeeps }) => {
    // Toggle content with paragraphs: no <p> inside <p>.
    {
        const r = await convert('blogger', '<label for="toggle1">Xem them</label><input type="checkbox" id="toggle1"><div class="toggle-content"><p>Noi dung an</p><p>Doan hai</p></div>');
        expect(!/<p>\s*<p/.test(r.out), 'toggle: đoạn văn lồng trong đoạn văn');
        expectKeeps(r, ['Noi dung an', 'Doan hai'], 'toggle');
    }
};
