// Cấu hình API. Đặt trong file .env (xem .env.example) hoặc dùng giá trị mặc định theo API-001.
// Biến EXPO_PUBLIC_* được Expo nhúng vào bundle, KHÔNG đặt secret ở đây.
export const API_BASE_URL: string = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'https://api.healmata.com/v1';
export const API_TIMEOUT_MS = 15000;
