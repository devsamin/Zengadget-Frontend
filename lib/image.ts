/**
 * Reads an uploaded image and shrinks it so it fits comfortably in
 * localStorage. A real backend would upload the file and return a URL.
 */
export async function readImage(file: File, maxSize = 700): Promise<string> {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error("Use a PNG, JPG or WebP image.");
  if (file.size > 8 * 1024 * 1024) throw new Error("Images must be under 8 MB.");

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot process images.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // WebP keeps transparency (logos) and is far smaller than PNG.
  return canvas.toDataURL("image/webp", 0.82);
}
