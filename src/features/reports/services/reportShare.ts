import { Share } from 'react-native';

/** Đưa báo cáo ra ngoài ứng dụng bằng khay chia sẻ của hệ điều hành, dưới dạng văn bản. */
export type ShareReport = (title: string, content: string) => Promise<void>;
export const shareReportText: ShareReport = async (title, content) => {
  await Share.share({ title, message: content });
};
