# PTKT-tools

Bộ công cụ HTML tĩnh, mở thẳng bằng trình duyệt, không cần build. `index.html` gom tất cả vào một trang.

| Tool | Việc |
|---|---|
| `tools/footnote.html` | Gắn link qua lại cho footnote, kiểm tra footnote trùng tên |
| `tools/beautify.html` | Dọn HTML (style rác, Word, Google Docs), gạch chân/tô màu link; đổi chữ hoa/thường, tạo slug |
| `tools/convert2wp.html` | Blogger hoặc WordPress khác → WordPress block |
| `tools/convert2blog.html` | WordPress → Blogger |
| `tools/hyperlink.html` | Gắn hyperlink nội bộ theo `tools/hyperlinks.json`, duyệt từng chỗ trước khi gán |

## Test

`convert2wp.html` có bộ regression chạy trang thật trong Chromium:

```
npm i -D playwright && npx playwright install chromium
node tests/convert2wp.test.mjs
node tests/convert2wp-download.test.mjs
```

Chạy trước khi commit bất kỳ thay đổi nào vào `tools/convert2wp.html`.

Suite thứ nhất phủ: canh giữa và cỡ ảnh, xoá font Blogger/Docs, attribute của block theo định dạng WordPress hiện tại (`style.typography.textAlign`, tiêu đề preset `x-large`; sai là WordPress bắt "Attempt Recovery" rồi nuốt nội dung), readmore, và các cấu trúc mà parser từng bỏ rơi trong im lặng: `<div>` lồng, `h4`–`h6`, bảng, chữ lẫn ảnh trong cùng đoạn, nhiều ảnh trong một khối, video nhúng.

Suite thứ hai lo phần tải ảnh. Nó dựng hai origin local, một có gửi `Access-Control-Allow-Origin` một không, để kiểm chuỗi fallback fetch → proxy → mở tab và định dạng file tải về.
