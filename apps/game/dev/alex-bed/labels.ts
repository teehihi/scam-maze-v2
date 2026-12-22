// Local labels for this developer entry only. No game dictionary changes.
const en = {
  subject: "ALEX / 607", flag: "TIMING PROXY · UNAPPROVED", loading: "Preparing the rehearsal…",
  error: "Cannot load the rehearsal. Check the development asset and WebGL 2.",
  play: "Play", pause: "Pause", restart: "Restart", skip: "Test skip", bones: "Skeleton",
  outfit: "Outfit", view: "Camera", timeline: "Take time",
  sets: { campus: "Campus shirt", home: "Home T-shirt" },
  views: { room: "Room 607", steps: "Footwork 3/4", light: "Room light", street: "Street light", face: "Face", front: "Front portrait", angle: "Three-quarter portrait", side: "Side" },
  beats: ["Stand", "Approach", "Turn", "Plant", "Sit", "Settle", "Lift legs", "Recline", "Rest"],
};
const vi: typeof en = {
  subject: "ALEX / 607", flag: "PROXY THỬ NHỊP · CHƯA DUYỆT", loading: "Đang chuẩn bị cảnh thử…",
  error: "Không thể tải cảnh. Hãy kiểm tra tệp chạy thử và WebGL 2.",
  play: "Phát", pause: "Tạm dừng", restart: "Từ đầu", skip: "Thử bỏ qua", bones: "Khung xương",
  outfit: "Trang phục", view: "Góc máy", timeline: "Thời điểm",
  sets: { campus: "Sơ mi đi học", home: "Áo thun ở nhà" },
  views: { room: "Phòng 607", steps: "Bước chân 3/4", light: "Đèn phòng", street: "Đèn đường", face: "Cận mặt", front: "Chính diện", angle: "Cận mặt 3/4", side: "Góc cạnh giường" },
  beats: ["Đứng", "Tiến lại giường", "Rẽ", "Dừng chân", "Ngồi mép giường", "Tì tay", "Đưa chân lên", "Ngả lưng", "Nằm nghỉ"],
};
export const labels = { en, vi };
export type View = keyof typeof en.views;
