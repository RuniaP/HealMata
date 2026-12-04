import { Share } from 'react-native';

/**
 * Đưa báo cáo ra ngoài ứng dụng bằng khay chia sẻ của hệ điều hành, dưới dạng văn bản.
 * Muốn tệp PDF hoặc HTML thật: dùng expo-print và expo-sharing rồi thay hàm này (cùng chữ ký).
 */
export type ShareReport = (title: string, content: string) => Promise<void>;
export const shareReportText: ShareReport = async (title, content) => {
  await Share.share({ title, message: content });
};
