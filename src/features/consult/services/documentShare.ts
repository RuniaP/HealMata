import { Share } from 'react-native';

/** Đưa tài liệu tư vấn ra ngoài ứng dụng bằng khay chia sẻ của hệ điều hành, dưới dạng văn bản. */
export type ShareDocument = (filename: string, content: string) => Promise<void>;
export const shareDocumentText: ShareDocument = async (filename, content) => {
  await Share.share({ title: filename, message: content });
};
