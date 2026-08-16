# PTKT-tools

Bộ công cụ HTML tĩnh, mở thẳng bằng trình duyệt, không cần build.

| Tool | Việc |
|---|---|
| `tools/convert2wp.html` | Blogger hoặc WordPress khác → WordPress block |
| `tools/convert2blog.html` | WordPress → PTKT |
| `tools/beautify.html` | Dọn HTML |
| `tools/footnote.html` | Kiểm tra footnote |
| `tools/hyperlink.html` | Chèn/thay hyperlink |

## Test

`convert2wp.html` có bộ regression chạy trang thật trong Chromium:

```
npm i -D playwright && npx playwright install chromium
node tests/convert2wp.test.mjs
node tests/convert2wp-download.test.mjs
```

Chạy trước khi commit bất kỳ thay đổi nào vào `tools/convert2wp.html`.
Suite phủ: canh giữa ảnh, xoá font Blogger, attribute của block (sai là
WordPress bắt "Attempt Recovery" rồi nuốt nội dung), và các cấu trúc mà
parser từng bỏ rơi trong im lặng — `<div>` lồng, `h4`–`h6`, bảng, chữ lẫn
ảnh trong cùng đoạn, video nhúng.

Suite thứ hai lo phần tải ảnh. Nó dựng hai origin local, một có gửi
`Access-Control-Allow-Origin` một không, để kiểm chuỗi fallback
fetch → proxy → mở tab và định dạng file tải về.
