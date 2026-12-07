# HealMata_FE: bối cảnh dự án (dùng để tiếp tục ở chat mới)

Cập nhật: 2026-12-04 (nối back-end dev). Dự án thực tập: ứng dụng di động HealMata (Expo React Native + TypeScript), phần Frontend. Backend do bạn trong nhóm làm, đã chạy thật trên Render cho Flow 01 (Auth) và Flow 02 (Thuốc, phần lịch).

## Nguồn tham chiếu (theo thứ tự ưu tiên khi mâu thuẫn)
0. **API_HANDOFF_FRONTEND (.md, bản 26/11/2026, và lược đồ PostgreSQL trong các file SQL migration 000001–000008; backend thật trên Render)**: hợp đồng thật của Flow 01 và Flow 02 (phần lịch thuốc). Cơ sở dữ liệu là **PostgreSQL**. Base URL `https://healthmata-api.onrender.com/api/v1`. Khi lệch với Backend Handoff v1.1 thì theo tài liệu này (xem `docs/backend-integration.md`).
1. **Backend Handoff v1.1** (file HTML do công ty cấp): quyết định "làm theo backend handoff". Hợp đồng chi tiết chỉ có Flow 01–03.
2. **Prototype HTML** (repo `github.com/RuniaP/healmata-prototype`, hiện v1.3): nguồn giao diện và luồng. Dùng `git clone`, không dùng web_fetch (GitHub chặn).
3. **Figma** (chỉ có ảnh Splash + Welcome): Welcome dùng màu Figma `#83C082`; phần còn lại theo prototype v1.2 (màu chính `#087B68`, font Lato).
4. Tài liệu BA (FSD, user stories, các ma trận): đã đọc, nhưng khi lệch với handoff/prototype thì theo handoff/prototype.
Cần xác nhận với FE Lead/BA: bảng màu chuẩn (Figma hay prototype), mật khẩu tối thiểu (8 theo Validation Matrix, prototype demo 6), Google/Facebook (handoff, prototype) hay Google/Apple (API-001).

## Công nghệ và cách chạy
- Expo SDK 57, React Navigation 7 (native-stack + bottom-tabs), zustand, expo-secure-store, expo-notifications (nhắc thuốc), expo-linear-gradient, expo-font + @expo-google-fonts/lato, @expo/vector-icons.
- `npx expo start -c`. Biến môi trường: `EXPO_PUBLIC_API_BASE_URL` (mặc định `https://healthmata-api.onrender.com/api/v1`), `EXPO_PUBLIC_USE_MOCK_AUTH` (mặc định `true` = chạy mock toàn bộ; `false` = gọi backend thật cho Auth và lịch thuốc, phần backend chưa có vẫn dùng mock, xem `BACKEND_HAS` trong `features/auth/utils/demoConfig.ts`). Xem `.env.example`.
- **Cơ sở dữ liệu backend: PostgreSQL** (xem `docs/backend-integration.md`, mục rà soát khớp backend).
- **Tài khoản backend thật:** `test@example.com` / `CorrectPassword123!` (hồ sơ seed `a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11` và `...a99`; tài khoản khác chưa dùng được vì backend chưa có `/profiles`). Request đầu sau khi server Render ngủ mất 30–50 giây (app dùng timeout 60 giây cho lần gọi đầu).
- **Tài khoản demo (mock):** `demo@healmata.com` / `Demo@1234`, có 2 hồ sơ: "Ngọc Mai" và "Mẹ · Bà Lan". Mã xác minh/khôi phục mẫu: `123456`.
- Build APK: EAS Build, profile `preview` với `android.buildType: "apk"` và `env.EXPO_PUBLIC_USE_MOCK_AUTH=true` trong `eas.json` (`.env` không được đưa lên máy chủ build).

## Cấu trúc `src`
```
app/App.tsx                  SafeAreaProvider + NavigationContainer, load font Lato
navigation/                  RootNavigator (Splash | Auth | App | SessionExpiredPopup), AuthNavigator, AppNavigator (stack), MainTabNavigator, linking
components/                  PrimaryButton(variant), AuthInput, PasswordInput, ScreenContainer(tab, headerRight), AppTabBar, StackTabBar,
                             Card, MenuRow, GradientButton, StatusPill, SectionHeading, StatTile, ChoiceChips, OptionList, ProgressBar, SummaryList...
theme/                       colors, typography, spacing, radius, shadows, sizes, safeArea, gradients (không hardcode giá trị trong screen)
services/apiClient.ts        fetch + timeout, bóc envelope {success,data}, lỗi {code, request_id, fields}, ApiError, Idempotency-Key, X-Correlation-ID, tự làm mới token khi 401 (gửi lại cùng Idempotency-Key), handler hết phiên
hooks/useFocusResource.ts    tải dữ liệu mỗi lần focus
utils/dateTime.ts            múi giờ (+07:00/+08:00), định dạng ngày giờ
features/auth                store zustand (authState machine), services, api (thật + mock), screens (Splash, Welcome, Login, SignUp, VerifyEmail, RecoverAccount, ResetPassword, LinkAccount, FirstSetup)
features/profile             Đổi hồ sơ (ProfileSwitchBar, ProfileSelect, ProfileCreate); hồ sơ đang dùng nhớ theo tài khoản
features/home                tab Hôm nay (GET /profiles/{id}/today)
features/medication          tab Thuốc: danh sách, form tạo/sửa, xem lại, chi tiết, dừng lịch, lần dùng + ghi nhận Đã uống, lịch sử
features/health              tab "Lịch sử sức khỏe": Mục 4 đầy đủ (hỏi đáp AI cơ bản, nhập số đo, chi tiết, hiệu chỉnh, biểu đồ cơ bản)
features/family              tab Gia đình: mời, nhận lời mời, xác nhận người nhận, giảm quyền, ngừng chia sẻ, rời quyền
features/account             tab Cá nhân + Trợ giúp + Dữ liệu và tài khoản + Xuất dữ liệu + Xóa tài khoản (Flow 10)
features/reminders           nhắc thuốc bằng thông báo cục bộ (Flow 08, cần expo-notifications)
features/sync                hàng đợi thao tác offline, đồng bộ, xung đột (Flow 09)
features/care                việc chăm sóc và bàn giao (Flow 11)
features/reports             phân tích theo kỳ và báo cáo đã lưu (Flow 12)
features/plus                Family Plus và khôi phục gói (Flow 13)
features/booking             chọn bác sĩ và đặt lịch (Flow 14), đổi, hủy lịch và theo dõi hoàn tiền (Flow 15)
features/consult             chuẩn bị, tham gia và tài liệu tư vấn (Flow 16)
features/support             phản ánh, hỗ trợ và kháng nghị (Flow 17)
```
Mỗi feature có `api/<x>Api.ts` (thật), `api/<x>ApiMock.ts` (giả lập cùng hình dạng), `services/`, `types/`, `utils/`, `screens/<tên>/<Tên>Screen.tsx` + `index.ts`.

## Quy ước quan trọng
- Chữ trong UI là tiếng Việt (Welcome theo Figma là tiếng Anh, nằm ở `welcomeTexts.ts`).
- Mọi lệnh ghi gửi `Idempotency-Key`; cùng một ý định dùng lại cùng khóa; lỗi mạng khi ghi = "Chưa rõ kết quả, bấm lại để gửi lại an toàn".
- Dữ liệu theo hồ sơ (`activeProfileId`); đổi hồ sơ thì bỏ dữ liệu cũ. Không lưu password/OTP/token ngoài SecureStore.
- Màn phụ dùng `<ScreenContainer tab="Health|Medication|Family|Account">` để thanh tab luôn hiện.
- Mock mặc định; nối backend thật bằng `EXPO_PUBLIC_USE_MOCK_AUTH=false`. Phần backend chưa có (today, lần dùng thuốc, Sức khỏe, Gia đình, đăng ký, xác minh email, đổi mật khẩu bằng mã, /profiles; đăng xuất đã nối `DELETE /auth/session`) vẫn chạy mock hoặc báo "chưa được máy chủ hỗ trợ". Khi backend bổ sung endpoint: đổi cờ trong `BACKEND_HAS`, chỉnh `*Api.ts`. Giả định nằm ở `docs/auth-api-assumptions.md`, `health-api-assumptions.md`, `family-api-assumptions.md`.
- Giao hàng cho người dùng: zip các file đã đổi (hoặc zip source đầy đủ), kèm lệnh xóa file cũ. Người dùng dùng Windows PowerShell.

## Trạng thái
| Phần | Trạng thái |
|---|---|
| Auth, session, token (SecureStore), Splash, Welcome | Xong. Nối backend thật: đăng nhập email, Google/Facebook (API; chưa có SDK), liên kết, làm mới phiên, gửi yêu cầu khôi phục. Còn mock/chưa hỗ trợ: đăng ký, xác minh email, đổi mật khẩu bằng mã |
| Hồ sơ và đổi hồ sơ | Xong (mock) |
| Hôm nay, Cá nhân, Trợ giúp | Xong (một số mục "Sắp có") |
| Thuốc (Flow 02) | Đủ màn theo prototype: s10, s11, s11-review, s28, s11-edit, popup dừng HM-POP-04. Lịch thuốc nối backend thật |
| Ghi nhận và hiệu chỉnh thuốc (Flow 03) | Đủ màn theo prototype: s12 (kèm popup HM-POP-02, trạng thái "Đang kiểm tra kết quả"), s13, s13-edit (Hiệu chỉnh, popup HM-POP-03: sửa giờ hoặc bỏ xác nhận nhầm). Chạy mock vì backend chưa có Flow 03; giả định API ở `docs/medication-api-assumptions.md`. Chưa có: hàng đợi offline (Flow 09) |
| Sức khỏe, Mục 4 (Flow 04) | Xong (mock): 4 luồng theo sơ đồ prototype v1.3 |
| Mời và kết nối người thân (Flow 05) | Đủ 6 bước theo prototype v1.3: s06, s07 (chặn mời chính mình), s07-review, s07-share (mã lời mời, hủy), s08 (popup nhận lời mời, từ chối), s09 (xác nhận đúng người). Chặn trùng lời mời đang mở. Mock, có nút test giả lập bên kia; giả định API ở `docs/family-api-assumptions.md` |
| Xem và nhập hộ trong quyền (Flow 06) | Chọn hồ sơ (s05) có thêm "Đang được chia sẻ cho bạn"; Hôm nay của người thân (s16): thuốc, sức khỏe, "Nhập số đo hộ", "Xem quyền đang nhận"; ghi nhận thuốc hộ (s12) và nhập số đo hộ (s15) theo phạm vi quyền; mất quyền thì hiện "Quyền truy cập đã thay đổi". Mock; giả định ở `docs/family-api-assumptions.md` mục 9–11 |
| Thu hồi quyền và rời kết nối (Flow 07) | Đủ theo prototype: s17 (Quyền kết nối, các dòng phạm vi, "Về gia đình"), giảm quyền với popup HM-POP-06 (tự gỡ nhập hộ khi hết xem thuốc và sức khỏe), ngừng chia sẻ, rời quyền; sau khi xong ở lại s17 hiện "Đã ngừng chia sẻ"; người nhận mất quyền thì thấy "Quyền truy cập đã thay đổi". Quyền của người nhận làm mới mỗi lần vào màn. Mock; giả định ở `docs/family-api-assumptions.md` mục 12 |
| Nhắc thuốc (Flow 08) | Đủ màn theo prototype: s18 (bật nhắc, quyền thông báo, thiết bị nhận, chuẩn bị lời nhắc, popup HM-POP-01), s18-plan (lời nhắc kế tiếp, mở lần dùng từ thông báo), s37 (thiết bị nhận, hủy lời nhắc trên thiết bị này). Lời nhắc là thông báo cục bộ qua `expo-notifications` (cần `npx expo install expo-notifications`), đặt cho 3 ngày tới và làm mới khi mở app, khi app quay lại từ nền, và sau khi tạo, sửa hoặc dừng lịch; không phụ thuộc backend. Nội dung thông báo riêng tư tối thiểu (không tên thuốc). Đăng xuất hoặc đổi tài khoản thì hủy lời nhắc. Chỉ đặt lời nhắc cho hồ sơ của chính mình. Chưa làm: đồng bộ "thiết bị nhận" giữa nhiều máy (cần backend), lời nhắc bỏ lỡ/nhắc lại |
| Offline, đồng bộ và đổi tài khoản (Flow 09) | Đủ theo prototype: banner "Bạn đang offline" trên mọi màn, s38 Đồng bộ dữ liệu (danh sách thao tác chờ của tài khoản này, "Đồng bộ ngay", popup "Cần kết nối để tiếp tục", bỏ thao tác), s38-conflict "Cần xem lại dữ liệu", s12 "Đã lưu trên máy · Chờ gửi", popup đăng xuất HM-POP-08 (Đồng bộ trước / Đăng xuất và bỏ phần chưa gửi / Ở lại). Ghi nhận thuốc, nhập số đo và lượt hỏi đáp khi mất mạng hoặc timeout được lưu trên máy (kho bảo mật, tách theo tài khoản) rồi tự đồng bộ khi mở app, khi app quay lại từ nền và khi có mạng; chi tiết ở `docs/offline-sync-notes.md`. Chỉ cho hồ sơ của chính mình (hồ sơ được chia sẻ gửi trực tiếp) |
| Xuất dữ liệu và xóa tài khoản (Flow 10) | Đủ theo prototype: s19-data (Dữ liệu và tài khoản), s22 (chọn loại dữ liệu và khoảng ngày, popup HM-POP-14 "Tạo tệp dữ liệu?"), s22-status (theo dõi, "Tải dữ liệu"), s21 (tác động xóa, "Xuất dữ liệu trước", popup HM-POP-13 nhập XOA), s21-status (theo dõi bằng mã yêu cầu sau khi phiên bị khóa, hiện ở màn đầu). Xuất dữ liệu dựng ngay trên máy từ các API hiện có, chỉ chủ hồ sơ, khoảng tối đa 366 ngày, tệp chia sẻ qua khay của hệ điều hành (JSON, không ghi ra ổ đĩa). Xóa tài khoản: server tiếp nhận thì mới đăng xuất, hủy lời nhắc, bỏ thao tác chờ; giả định API ở `docs/account-api-assumptions.md` (mock vì backend chưa có) |
| Việc chăm sóc và bàn giao (Flow 11) | Đủ theo prototype: s40 (danh sách việc), s41 (tạo việc, mời người đang được chia sẻ), s43 (nhận hoặc từ chối), s42 (chi tiết theo vai và trạng thái, popup HM-POP-16 hoàn tất), s45 (yêu cầu bàn giao, popup HM-POP-17), s46 (người mới chấp nhận hoặc từ chối), s42-assign (phân công lại sau khi bị từ chối hoặc quyền thay đổi), s44 (bảng gia đình), s47 (lịch sử phối hợp), s48 (nhắc phối hợp, lưu riêng). Quyền theo `allowed_actions` do server tính; lệnh ghi có Idempotency-Key và expected_version. Người hiện hành hoàn tất được cả khi offline (hàng đợi `CARE_COMPLETE`). Quyền kết thúc thì việc của người đó chuyển "Cần phân công lại". Vào từ Hôm nay (hồ sơ của mình và hồ sơ được chia sẻ). Mock; giả định API ở `docs/care-api-assumptions.md` |
| AI phân tích và tạo báo cáo (Flow 12) | Đủ theo prototype: s31 (chọn kỳ 3/7/30/60/90 ngày, độ phủ dữ liệu), s31-ai-report (xem trước), s34 (tạo báo cáo: kỳ, khoảng ngày, dữ liệu sức khỏe bắt buộc, thêm thuốc tùy chọn), s32 (báo cáo đã lưu), s33 (nội dung đầy đủ: tổng quan, điểm theo dõi mẫu, xu hướng, tín hiệu, yếu tố cùng xuất hiện, kế hoạch theo dõi, nguồn), s33-share (tải bản đầy đủ), s29 truy về ghi nhận nguồn. Phân tích chạy trên máy từ các lượt hỏi đáp đã lưu (không phải mô hình AI thật), báo cáo đã lưu giữ nguyên nội dung và lưu trong kho bảo mật tách theo tài khoản; xem `docs/reports-notes.md` |
| Family Plus và khôi phục gói (Flow 13) | Đủ theo prototype: s35 (quyền lợi và giá 59.000 đ/tháng, các quyền cơ bản luôn có; mở từ Cá nhân → Family Plus), s35-checkout (xem lại gói, kênh mua giả lập), s36 (quản lý: xác minh, popup HM-POP-16 tắt gia hạn, khôi phục), s36-restore (khôi phục bằng mã giao dịch). Quyền lợi do server xác minh, app không tự cấp. Chạy mock với kênh cửa hàng mô phỏng; chưa tích hợp cửa hàng ứng dụng thật; giả định API ở `docs/plus-api-assumptions.md`. Đối soát tài chính (ops06) là màn nội bộ, không thuộc app |
| Chọn bác sĩ và đặt lịch (Flow 14) | Đủ theo prototype: s49 (tìm theo tên hoặc chuyên khoa, trạng thái không có kết quả), s50 (hồ sơ bác sĩ, phí, trước khi đặt lịch), s51 (người được tư vấn, ngày, khung giờ, lý do, xác nhận đúng người), s52 (báo giá, giữ chỗ 5 phút có đếm ngược), s53 (thanh toán mô phỏng), s54 (đã xác nhận hoặc đã trả chưa tạo được lịch: kiểm tra lại hoặc yêu cầu hoàn), s55 (lịch tư vấn), s56 (chi tiết). Người chăm sóc đặt hộ cho hồ sơ được chia sẻ. Mock với cổng thanh toán mô phỏng; giả định API ở `docs/booking-api-assumptions.md`. Vào từ Hôm nay → Tư vấn cùng bác sĩ. Chưa làm (các luồng sau): chuẩn bị buổi tư vấn, tham gia tư vấn, tài liệu sau tư vấn, phản ánh |
| Đổi, hủy lịch và hoàn tiền (Flow 15) | Đủ theo prototype: s55 (danh sách lịch), s56 (chi tiết; lối vào Đổi hoặc hủy lịch / Theo dõi hoàn tiền), s57 (điều kiện và ảnh hưởng tiền do server tính: hạn 2 giờ trước lịch, đổi không thêm phí, dự kiến hoàn; popup HM-POP-18 xác nhận hủy; \"Yêu cầu hoàn tiền đã tồn tại\" khi đã hủy), s51-change (chọn lịch thay thế, người được tư vấn và bác sĩ giữ nguyên, lịch cũ giữ cho đến khi đổi thành công), s52-change (lịch cũ → lịch mới, chênh lệch phí), s58 (theo dõi hoàn tiền: đã nhận → đang xử lý → đã xác minh; không viết \"tiền đã về\"). Lệnh ghi có Idempotency-Key và expected_version; lỗi khung giờ vừa bị chiếm thì lịch cũ giữ nguyên. Yêu cầu hoàn của Flow 14 (lịch chưa xác nhận) cũng dẫn tới s58. Mock; giả định API và câu hỏi cần BA chốt (sau mốc 2 giờ có hủy được không) ở `docs/booking-api-assumptions.md` |
| Chuẩn bị, tham gia và tài liệu (Flow 16) | Đủ phía người dùng theo prototype: s59 (chọn dữ liệu chia sẻ: thuốc, sức khỏe 7 ngày, báo cáo sẵn sàng; popup HM-POP-19 xem lại phạm vi và xác nhận chia sẻ; thu hồi quyền xem packet; packet có phiên bản riêng, gắn một lịch, chỉ chủ hồ sơ chia sẻ), s60 (kiểm tra micro, camera, mạng; tham gia cần lịch đã xác nhận và có mạng), s61 (buổi tư vấn mô phỏng, đồng hồ, gián đoạn và nối lại cùng phiên, hỏi xác nhận trước khi kết thúc), s62 (kết nối, dịch vụ, tài liệu là ba lớp riêng), s63 (chỉ xem tài liệu đã công bố; tải qua khay chia sẻ dạng văn bản). Lịch bị hủy thì packet tự thu hồi. Phía bác sĩ không có trong app; bản mock có nút \"Test\" giả lập gián đoạn, bác sĩ xác nhận dịch vụ, công bố và hiệu chỉnh tài liệu. Cuộc gọi hình chưa có dịch vụ thật. Giả định API và câu hỏi cần chốt (báo cáo chỉ nằm trên máy) ở `docs/consult-api-assumptions.md` |
| Phản ánh, hỗ trợ và kháng nghị (Flow 17) | Đủ phía người dùng theo prototype: s64 (nhóm phản ánh, mã tham chiếu, mô tả, tên tệp minh chứng, xác nhận; popup xem lại; tiếp nhận chưa là kết luận), s65 danh sách và tìm theo mã ca hoặc tham chiếu, s65 chi tiết (trạng thái, quyết định, biện pháp, dòng thời gian, gửi bổ sung), s65-appeal (chỉ sau khi có quyết định, gắn đúng phiên bản quyết định đã đọc, mỗi quyết định một lần). Quyết định biện pháp không được trình bày như hoàn tiền hay hiệu chỉnh đã xong. Lối vào từ Trợ giúp, chi tiết lịch, hoàn tiền, sau buổi tư vấn, tài liệu (điền sẵn mã lịch và nhóm gợi ý). Cần có mạng, không xếp hàng offline. Tệp minh chứng chỉ lưu tên. Nhân viên (ops10) và bác sĩ (doc09) không có trong app; bản mock có nút \"Test:\" giả lập phân tuyến và quyết định. Giả định API và câu hỏi cần chốt ở `docs/support-api-assumptions.md` |
| Chưa làm | Báo cáo AI nhiều kỳ (Mục 12, s31), nhắc thuốc (s18/s37), offline và đồng bộ, i18n VI/EN, cỡ chữ trong app, Hôm nay của người thân (s16), phân công và bàn giao, thanh toán, cuộc gọi, Google/Facebook thật, refresh token |

## Kiểm thử
Bộ test Node (tsx) chạy trên mock, không có trong project Expo của người dùng: `test/*.test.ts` (authStore, apiClient, medication, health, family, flow06, reminders, sync, account, care, reports, plus, booking, booking-change, consult, support) và `test/stubs`.
Chạy ở sandbox: `npx tsx test/<tên>.test.ts`; cần `tsx`, `@types/node` và stub cho react-native/expo-secure-store (xem `test/setup.ts`).

## Việc có thể làm tiếp
1. **Prototype đã làm hết Flow 01–17 phía người dùng.** Flow 18 (Đối soát và chi trả) toàn bộ là vai Finance, reviewer, executor, bác sĩ nên không có màn trong app người dùng. Đang ở bước kiểm từng flow bằng hình: dùng `docs/FLOW_CHECKLIST.md` (bảng route prototype ↔ màn app, tiêu đề lệch chữ, các điểm lệch cần quyết). **Flow 18** (Đối soát và chi trả) là màn nội bộ, thường không thuộc app người dùng. Không còn lối vào nào báo "sắp có"; `features/account/screens/comingSoon.ts` không còn nơi dùng (xóa được nếu muốn). Đọc `FLOW_COVERAGE.md` và mã nguồn prototype (`git clone`) để lấy đặc tả.
2. Cập nhật bảng báo cáo thực tập (file Word) với các phần đã làm; viết báo cáo hằng ngày.
3. Build APK (EAS) để nộp và để thử nhắc thuốc, offline trên máy thật (`npx expo install expo-notifications` trước khi build).
4. Khi backend bổ sung: `/profiles` (và bật `HONOR_FIRST_SETUP_FLAG`), đăng ký/xác minh email/đổi mật khẩu bằng mã, API lần dùng thuốc, rồi các Flow 03–14: sửa `*Api.ts`, types, mapper và đổi cờ `BACKEND_HAS`. Xem từng file `docs/*-api-assumptions.md` và `docs/backend-integration.md` (mục rà soát khớp backend).
5. Chạy thử app với `EXPO_PUBLIC_USE_MOCK_AUTH=false` trên máy thật với `test@example.com` (sandbox không gọi được onrender.com).
6. **Quyết định đang hoãn:** backend yêu cầu "xóa cache dữ liệu bệnh nhân cục bộ" khi đăng xuất. Hiện app giữ lại hàng đợi đồng bộ (theo popup đăng xuất của prototype) và báo cáo đã lưu. Chưa quyết có xóa báo cáo đã lưu khi đăng xuất hay không.

## Chạy với back-end dev (Node) cho Flow 03–17
Back-end dev (`healmata-backend`, Node/Express + PostgreSQL) phục vụ toàn bộ hợp đồng API của app trên database `healmata_local` (schema gốc + schema mở rộng 30 bảng). Bật bằng `EXPO_PUBLIC_BACKEND_FULL=true` và `EXPO_PUBLIC_USE_MOCK_AUTH=false`; chi tiết ở `docs/backend-local.md`. Kiểm hợp đồng: `npx tsx test/backend-contract.test.ts` (13/13). Không thay thế back-end Go của nhóm (`RuniaP/HealMata_be`, chỉ có Flow 01–02); thanh toán, biên nhận, đăng nhập mạng xã hội và phía bác sĩ, nhân viên là mô phỏng.

## Quy ước giao diện: khung màn hình
- `ScreenContainer` hiện **mặc định** nút quay lại (khi có `onBack`) và thanh hồ sơ "Đổi hồ sơ" (`ProfileSwitchBar`, nằm ở `src/components/`). Thanh tự ẩn khi chưa đăng nhập hoặc chưa có hồ sơ (màn đăng nhập, đăng ký, khôi phục, thiết lập lần đầu).
- **Không** tự thêm `<ProfileSwitchBar />` vào màn; muốn tắt thì truyền `profileBar={false}`. Chỉ ba màn được tắt: Hôm nay (thanh nằm dưới logo nên tự đặt vị trí), Chọn hồ sơ, Tạo hồ sơ. `test/screenChrome.test.ts` kiểm quy ước này.
- Prototype còn có nút trợ giúp (?) và chọn ngôn ngữ (VI) ở mọi màn. App mới có trợ giúp ở một số màn (`HelpHeaderButton`); chưa có chọn ngôn ngữ vì chưa có i18n.
