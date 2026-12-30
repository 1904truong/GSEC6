// Thu nhỏ ảnh đại diện ngay trên máy học sinh trước khi gửi: cắt vuông ở giữa, 256px, JPEG.
// Vẽ lại qua canvas nên thông tin kèm trong ảnh gốc (nơi chụp, máy chụp) không được gửi đi (Spec 15).
const SIDE = 256;

/** Trả ảnh dạng data URL, dùng cho cả xem trước và gửi đi. Tệp không phải ảnh thì ném lỗi. */
export async function shrinkPhoto(file: Blob): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const { naturalWidth: w, naturalHeight: h } = img;
    const side = Math.min(w, h);
    const canvas = document.createElement('canvas');
    canvas.width = SIDE;
    canvas.height = SIDE;
    const g = canvas.getContext('2d');
    if (!g || side === 0) throw new Error('photo');
    // JPEG không có nền trong suốt: ảnh PNG trong suốt được lót trắng.
    g.fillStyle = 'white';
    g.fillRect(0, 0, SIDE, SIDE);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, SIDE, SIDE);
    return canvas.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}
