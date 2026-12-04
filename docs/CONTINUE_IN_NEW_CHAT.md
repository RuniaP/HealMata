# Cách tiếp tục dự án HealMata_FE ở chat mới

## 1. Chuẩn bị (làm một lần)
1. **Mã nguồn**: dùng file `HealMata_FE_full_source_latest.zip` mới nhất (đã gồm mọi thay đổi đến ngày ghi trong `docs/PROJECT_CONTEXT.md`). Nếu bạn đã giải nén các zip nhỏ theo từng Flow vào project của mình thì project của bạn cũng tương đương; zip đầy đủ chỉ để chắc chắn khớp.
2. **Tài liệu đính kèm khi cần**: `API_HANDOFF_FRONTEND.md` (bản mới nhất của bạn backend), các file SQL migration, `HealMata_Backend_Handoff_v1_1.html`.
3. **Prototype**: repo `github.com/RuniaP/healmata-prototype` (chat mới dùng `git clone`, không dùng web_fetch).
4. Chat mới nên mở **trong Project "HealMata"** để dùng chung ghi nhớ của dự án.

## 2. Tin nhắn đầu tiên gửi ở chat mới (sao chép và sửa dòng "Việc cần làm")
```
Mình tiếp tục dự án HealMata_FE (Expo React Native) từ chat trước. Hãy giải nén zip đính kèm, đọc docs/PROJECT_CONTEXT.md và docs/CONTINUE_IN_NEW_CHAT.md để nắm bối cảnh.
Quy ước: làm theo Backend Handoff và prototype (repo RuniaP/healmata-prototype, dùng git clone); backend thật chỉ có Flow 01–02, phần còn lại chạy mock; giao lại bằng zip các file đã đổi kèm lệnh PowerShell xóa file cũ nếu có.
Việc cần làm: <ví dụ: build APK / cập nhật bảng báo cáo thực tập / nối backend khi có endpoint mới>
```

## 3. Quy ước làm việc đã dùng
- Mỗi Flow của prototype: đối chiếu đặc tả (`FLOW_COVERAGE.md` và mã prototype) với app, bổ sung phần thiếu, viết test (`test/*.test.ts`), typecheck, cập nhật `docs/`, rồi giao một zip các file đổi.
- Phần backend chưa có: mock + file giả định `docs/<tên>-api-assumptions.md` để gửi bạn backend; đổi cờ trong `BACKEND_HAS` (`src/features/auth/utils/demoConfig.ts`) khi backend có.
- Thông báo cho người dùng bằng tiếng Việt, ngắn gọn, nói rõ điều gì đã kiểm chứng (test, typecheck) và điều gì chưa (chạy trên máy thật).

## 4. Việc đang dở hoặc cần bạn quyết
Xem mục "Việc có thể làm tiếp" trong `docs/PROJECT_CONTEXT.md`: build APK, báo cáo thực tập, APK, quyết định về xóa báo cáo đã lưu khi đăng xuất, và các endpoint còn thiếu ở backend (`/profiles`, OTP, API lần dùng thuốc).

## 5. Kiểm tra nhanh sau khi giải nén ở máy bạn
```powershell
npm install
npx expo install expo-notifications
npx expo start -c
```
Đặt `EXPO_PUBLIC_USE_MOCK_AUTH=false` trong `.env` để thử backend thật (đăng nhập `test@example.com` / `CorrectPassword123!`).
