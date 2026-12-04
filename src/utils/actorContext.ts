// Người thao tác hiện tại cho API giả lập (tài khoản đang đăng nhập). Backend thật tự lấy từ token.
let actorName = 'Bạn';
let actorId = 'acc_me';
export const setActorName = (name?: string | null) => {
  actorName = name?.trim() || 'Bạn';
};
export const getActorName = () => actorName;
export const setActorId = (id?: string | null) => {
  actorId = id?.trim() || 'acc_me';
};
export const getActorId = () => actorId;
