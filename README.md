# PTKT-tools

Bộ công cụ HTML tĩnh, mở thẳng bằng trình duyệt, không cần build. `index.html` gom tất cả vào một trang, mỗi tool một tab ở thanh bên; mở lên vào thẳng tab Convert to WordPress.

Bản dùng hằng ngày: GitHub Pages build từ `main` tại https://shibadata.github.io/PTKT-tools/. Nhánh khác không có link Pages: checkout nhánh (hoặc `git worktree add`) rồi mở `index.html` trực tiếp.

| Tool | Việc |
|---|---|
| `tools/footnote.html` | Gắn link qua lại cho footnote, kiểm tra footnote trùng tên |
| `tools/beautify.html` | Dọn HTML (style rác, Word, Google Docs), gạch chân/tô màu link; đổi chữ hoa/thường, tạo slug |
| `tools/convert2wp.html` | Blogger hoặc WordPress khác → WordPress block |
| `tools/convert2blog.html` | WordPress → Blogger |
| `tools/hyperlink.html` | Gắn hyperlink nội bộ theo `tools/hyperlinks.json`, duyệt từng chỗ trước khi gán |
| `tools/embed.html` | Embed Builder: sinh HTML Blogger cho video YouTube, bảng tweet, ảnh quote. Chỉ Blogger; bản WordPress đi qua `convert2wp.html`. Chưa có test tự động |

## Test

`convert2wp.html` có bộ regression chạy trang thật trong Chromium:

```
npm i --no-save playwright && npx playwright install chromium
node tests/convert2wp.test.mjs
node tests/convert2wp-download.test.mjs
```

Repo không có `package.json`; `--no-save` để không sinh file đó. `node_modules/` và `package-lock.json` đã nằm trong `.gitignore`. Chromium tải về thư mục cache của Playwright, ngoài repo.

Chạy trước khi commit bất kỳ thay đổi nào vào `tools/convert2wp.html`.

Mỗi lần sửa lỗi thêm một file ca vào `tests/convert2wp-cases/` (xem README trong đó); `convert2wp.test.mjs` tự nạp theo thứ tự tên file, nên gỡ một bản sửa thì gỡ luôn file ca của nó.

Tình trạng: `10-separator-captions.mjs` (caption ảnh trong `div.separator`, commit `cae6878`) được commit khi máy chưa có Playwright, chưa chạy lần nào; đang chờ kiểm tay. Chạy suite đầy đủ trước lần sửa `convert2wp.html` kế tiếp.

Suite thứ nhất phủ: canh giữa và cỡ ảnh, xoá font Blogger/Docs, attribute của block theo định dạng WordPress hiện tại (`style.typography.textAlign`, tiêu đề preset `x-large`; sai là WordPress bắt "Attempt Recovery" rồi nuốt nội dung), readmore, và các cấu trúc mà parser từng bỏ rơi trong im lặng: `<div>` lồng, `h4`–`h6`, bảng, chữ lẫn ảnh trong cùng đoạn, nhiều ảnh trong một khối, video nhúng. Các ca trong `tests/convert2wp-cases/` chạy cuối suite này.

Suite thứ hai lo phần tải ảnh. Nó dựng hai origin local, một có gửi `Access-Control-Allow-Origin` một không, để kiểm chuỗi fallback fetch → proxy → mở tab và định dạng file tải về.
