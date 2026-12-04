import { Share } from 'react-native';

/**
 * Đưa tệp JSON ra ngoài ứng dụng bằng khay chia sẻ của hệ điều hành (Lưu vào Tệp, gửi email...).
 * Dùng Share của React Native nên không cần thêm thư viện; nội dung được chia sẻ dưới dạng văn bản JSON.
 * Muốn xuất thành tệp .json thật: dùng expo-file-system + expo-sharing và thay hàm này (cùng chữ ký).
 */
export type ShareFile = (filename: string, content: string) => Promise<void>;

export const shareJsonFile: ShareFile = async (filename, content) => {
  await Share.share({ title: filename, message: content });
};
