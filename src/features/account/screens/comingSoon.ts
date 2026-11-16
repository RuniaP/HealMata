import { Alert } from 'react-native';

/** Các mục của module khác chưa làm: báo "đang phát triển" thay vì để nút không phản hồi. */
export const showComingSoon = () => Alert.alert('Sắp có', 'Tính năng này đang được phát triển.');
