export default async ({ convert, expect, expectKeeps }) => {
    // Size-token rewrite applies to Google-hosted Blogger images only.
    {
        const r = await convert('blogger', '<div class="separator" style="clear: both; text-align: center;"><img src="https://example.com/media/s3/chart.png" width="600" height="300"></div>' +
            '<div class="separator" style="clear: both; text-align: center;"><img src="https://blogger.googleusercontent.com/img/a/AVvX=w400-h267-rw" width="400" height="267"></div>');
        expect(r.out.includes('https://example.com/media/s3/chart.png'), 'URL ảnh ngoài Blogger bị sửa hỏng');
        expect(r.out.includes('/img/a/AVvX=s16000'), 'URL Blogger kiểu =w400-h267-rw chưa đổi sang bản gốc');
    }
};
