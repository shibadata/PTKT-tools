export default async ({ convert, expect, expectKeeps }) => {
    // Small-image and float rules apply to images in paragraphs and caption tables too.
    {
        const r = await convert('blogger', '<p><a href="https://b.com/x.jpg" style="clear:left; float:left"><img width="120" height="120" data-original-width="500" data-original-height="500" src="https://blogger.googleusercontent.com/img/b/A/w120-h120/tg.jpg"></a>Tac gia la nha kinh te.</p>' +
            '<table class="tr-caption-container"><tr><td><img width="150" height="100" data-original-width="1600" data-original-height="1067" src="https://blogger.googleusercontent.com/img/b/B/w150-h100/n.jpg"></td></tr><tr><td class="tr-caption">Nho</td></tr></table>');
        expect(/"align":"left"[\s\S]*tg\.jpg/.test(r.out), 'ảnh float:left trong <p> bị ép căn giữa');
        expect(/<p>Tac gia la nha kinh te\.<\/p>/.test(r.out), 'còn sót <a> rỗng sau khi tách ảnh khỏi đoạn');
        expect(/"width":"150px"/.test(r.out) && !/"width":"840px"/.test(r.out), 'ảnh nhỏ 150px trong bảng ảnh bị phóng 840px');
    }
};
