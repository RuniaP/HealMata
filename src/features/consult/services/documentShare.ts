import { Share } from 'react-native';

/**
 * Đưa tài liệu tư vấn ra ngoài ứng dụng bằng khay chia sẻ của hệ điều hành, dưới dạng văn bản.
 * Muốn tệp HTML hoặc PDF thật: dùng expo-print và expo-sharing rồi thay hàm này (cùng chữ ký).
 */
export type ShareDocument = (filename: string, content: string) => Promise<void>;
export const shareDocumentText: ShareDocument = async (filename, content) => {
  await Share.share({ title: filename, message: content });
};
