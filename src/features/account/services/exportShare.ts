import { Share } from 'react-native';

/** Đưa tệp JSON ra ngoài ứng dụng bằng khay chia sẻ của hệ điều hành (Lưu vào Tệp, gửi email...). */
export type ShareFile = (filename: string, content: string) => Promise<void>;

export const shareJsonFile: ShareFile = async (filename, content) => {
  await Share.share({ title: filename, message: content });
};
