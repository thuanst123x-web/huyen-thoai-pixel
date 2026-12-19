HUYỀN THOẠI PIXEL - BẢN KHỞI ĐẦU FIREBASE (SPARK FREE)

CÓ GÌ TRONG BẢN NÀY?
- Đăng ký/đăng nhập email + mật khẩu bằng Firebase Authentication.
- Lưu các chỉ số nhân vật vào Realtime Database sau mỗi 8 giây khi có thay đổi.
- Ghi vị trí/cấp độ vào presence để đếm người đang trực tuyến; tự xóa presence khi ngắt kết nối.
- Không có server riêng. Đây mới là đồng bộ tài khoản, dữ liệu nhân vật và trạng thái online cơ bản.

LÀM TRÊN ANDROID
1) Mở Chrome và vào https://console.firebase.google.com/ . Đăng nhập Google.
2) Chọn Add project / Tạo dự án. Đặt tên HuyenThoaiPixel. Tắt Google Analytics để đơn giản, rồi tạo dự án.
3) Trong Project Overview, nhấn biểu tượng Web </> để đăng ký ứng dụng web. Đặt tên Huyen Thoai Pixel Web, không cần Hosting ở bước này.
4) Firebase hiện đoạn firebaseConfig. Sao chép các giá trị apiKey, authDomain, projectId, appId.
5) Mở firebase-config.js bằng Acode hoặc Spck Editor. Thay các giá trị mẫu bằng giá trị trong Console.
6) Tạo Realtime Database: Build > Realtime Database > Create Database. Chọn khu vực gần Việt Nam nếu có (ví dụ Singapore/asia-southeast1). Sau khi tạo, sao chép URL Database và điền vào databaseURL trong firebase-config.js.
7) Vào Build > Authentication > Get started > Sign-in method > Email/Password > Enable > Save.
8) Vào Realtime Database > Rules. Dán nội dung file database.rules.json, nhấn Publish. KHÔNG dùng Test mode / public read-write.
9) Đưa toàn bộ file trong thư mục này lên một website HTTPS để chạy thử. Không mở index.html bằng file:// vì trình duyệt chặn JavaScript module. Có thể dùng Firebase Hosting hoặc GitHub Pages; cả trang game phải được phục vụ qua HTTPS.
10) Mở trang game trên Chrome Android, nhấn Tài khoản > Đăng ký. Tạo tài khoản bằng email của bạn. Đăng xuất rồi đăng nhập lại để kiểm tra dữ liệu nhân vật được tải lên.

LƯU Ý BẢO MẬT VÀ GIỚI HẠN
- firebase-config.js chứa cấu hình client, không phải mật khẩu. Không bao giờ đưa service-account JSON, private key hoặc mật khẩu quản trị vào game.
- Rules hiện cho phép người chơi chỉ ghi hồ sơ và presence của chính họ; người đã đăng nhập có thể đọc hồ sơ/presence để phục vụ tính năng online.
- Vì game chạy ở client, người chơi có thể sửa dữ liệu trên máy của họ. Chưa dùng dữ liệu client để quyết định giao dịch, số xu, vật phẩm hiếm, sát thương hay kết quả boss trong PvP.
- Chợ trời người chơi, chuyển vật phẩm/xu và PvP công bằng cần logic tin cậy phía máy chủ (ví dụ Cloud Functions/Nakama). Không thể bảo đảm an toàn chỉ bằng cách giấu nút hoặc JavaScript.
- Gói Spark miễn phí có hạn mức và giới hạn đồng thời. Kiểm tra bảng giá Firebase trước khi mở cho đông người.

CẤU TRÚC DỮ LIỆU
players/{uid}/character = thông tin nhân vật do chính tài khoản đó lưu.
presence/{uid} = tên hiển thị, tọa độ, cấp độ và thời điểm cập nhật online.
