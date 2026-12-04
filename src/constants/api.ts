// Cấu hình API. Đặt trong file .env (xem .env.example) hoặc dùng giá trị mặc định theo API-001.
// Biến EXPO_PUBLIC_* được Expo nhúng vào bundle, KHÔNG đặt secret ở đây.
export const API_BASE_URL: string = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'https://healthmata-api.onrender.com/api/v1';
export const API_TIMEOUT_MS = 15000;
// Backend trên Render tự ngủ sau 15 phút không có request; request đầu tiên sau đó mất 30–50 giây để khởi động lại.
export const API_COLD_START_TIMEOUT_MS = 60000;
