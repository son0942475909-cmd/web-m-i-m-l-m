# Đăng video dự án

Sau khi cập nhật website từ GitHub, đăng nhập bằng tài khoản quản trị Google của dự án. Vào **Hình ảnh & video** tại `/quan-tri/video`. Cũng có thể vào **Nội dung → Video**.

1. Dán liên kết của **một video** vào ô đầu tiên.
2. Nhấn **Đăng video**. Có thể để trống tên, hệ thống sẽ đặt tên theo ngày giờ Việt Nam. Nếu muốn, chọn khung dọc hoặc ngang rồi bấm **Xem trước** trước khi đăng. Liên kết YouTube Shorts tự chọn khung dọc.
3. Khi máy chủ báo thành công, chọn **Xem trên web** hoặc mở `/#video-du-an` trong cửa sổ ẩn danh. Các liên kết mới nhất nằm ngay sau hai phim có sẵn. Tải lại nếu trang đã mở từ trước.

## Chuẩn bị liên kết

- **Google Drive** — Mở tệp video đã xử lý xong, chọn **Chia sẻ → Bất kỳ ai có đường liên kết → Người xem → Sao chép đường liên kết**. Dùng liên kết tệp, tránh liên kết thư mục. Quyền chia sẻ áp dụng cho tất cả người có liên kết.
- **YouTube** — Chọn **Công khai** hoặc **Không công khai**, bật **Cho phép nhúng** rồi chọn **Chia sẻ → Sao chép**. Người xem website sẽ thấy được đường liên kết ngay cả khi video ở chế độ Không công khai.
- Nếu chỉ quản trị viên xem được, hãy thử liên kết khi đã đăng xuất. Kiểm tra lại quyền xem, quyền nhúng, giới hạn tài khoản và trạng thái xử lý của nhà cung cấp. Người xem có thể dùng nút mở video trực tiếp bên dưới trình phát.

## Quản lý thư viện

- Có thể sửa tên, thay liên kết, đổi khung hình, ẩn, hiện lại hoặc gỡ video đã thêm bằng liên kết. Gỡ chỉ xóa liên kết trên website. Tệp gốc và quyền chia sẻ trên Drive hoặc YouTube vẫn giữ nguyên.
- Khi thấy **Chế độ dùng thử**, mọi thay đổi chỉ có trên trình duyệt đó. Tài khoản quản trị thật lưu liên kết vào Firestore của dự án. Nếu không nhận được xác nhận, bấm **Tải lại** để kiểm tra trước khi thử lại.
- Nếu thư viện đang ẩn, bật phần **Hình ảnh** trong cấu hình **Web dự án**. Liên kết đã xuất bản là dữ liệu công khai. Việc ẩn cả phần giao diện không thu hồi quyền truy cập video.
- Hai phim kèm website là tệp tĩnh trong `public/videos/`, ảnh bìa trong `public/bia-video/`. Thông tin ở `src/data/video-du-an.json`. Phim bản đồ minh họa 5 phân khu trong khi trang dự án mô tả 4 phân khu A–D. Đã đặt lưu ý trong trình phát để người xem đối chiếu hồ sơ quy hoạch.

## Dung lượng và lưu trữ

Hai MP4 kèm sẵn chiếm khoảng 32,39 MB. Video thêm bằng liên kết nằm trên Drive hoặc YouTube, không cần đưa tệp vào GitHub hoặc phát hành lại website. Trình phát chỉ tải sau khi khách chọn xem.

Ứng dụng dùng quyền quản trị hiện có của bộ sưu tập Firestore `news`. Mục video có mã bắt đầu bằng `video-yt-` hoặc `video-drive-`, chuyên mục `Video ngang` hoặc `Video dọc`, cùng liên kết xem ở trường `summary`. Trang công khai chỉ đọc bản ghi có `published == true`.

Để kiểm tra dung lượng, chạy `node tools/kiem-tra-dung-luong.mjs`. Khi nhập lại mã nguồn vào AI Studio, dùng ZIP của mã nguồn GitHub. Tránh đưa các thư mục sinh tự động như `node_modules`, `.git`, `dist` hoặc `dist-server` vào gói nguồn.
