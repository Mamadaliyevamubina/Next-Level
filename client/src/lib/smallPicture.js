// A photo from a phone is 3 to 10 MB. A profile picture needs about 5 KB: the middle of the photo as a small square. This
// happens in the browser, so the big photo (and the place it was taken, which phones write into it) is never sent.
const SIDE = 176; // pixels
const LIMIT = 15_000; // bytes

const toJpeg = (canvas, quality) => new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', quality); });

export async function smallPicture(file) {
  if (file.size > 40_000_000) throw new Error('This picture is bigger than 40 MB. Choose a smaller one.');
  let bitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error('This picture could not be opened. Choose a JPG or PNG picture.'); }
  const side = Math.min(bitmap.width, bitmap.height);
  // Portraits: the face is usually above the middle.
  const top = bitmap.height > bitmap.width ? (bitmap.height - side) * 0.3 : 0;
  const canvas = document.createElement('canvas');
  canvas.width = SIDE;
  canvas.height = SIDE;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, SIDE, SIDE);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, top, side, side, 0, 0, SIDE, SIDE);
  bitmap.close();
  for (const quality of [0.72, 0.6, 0.45, 0.3]) {
    const blob = await toJpeg(canvas, quality);
    if (blob && blob.size <= LIMIT) return blob;
  }
  throw new Error('This picture could not be made small enough. Choose another one.');
}
