import type { SupabaseClient } from '@supabase/supabase-js';

export const isPicture = (f: File) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name);

/** Redraws the picture at web size. This also drops hidden data such as where it was taken. */
async function shrink(file: File) {
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error(`“${file.name}” can’t be opened here. Please save it as a JPG or PNG and try again.`);
  });
  const scale = Math.min(1, 1600 / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  const w = (canvas.width = Math.max(1, Math.round(picture.width * scale)));
  const h = (canvas.height = Math.max(1, Math.round(picture.height * scale)));
  canvas.getContext('2d')!.drawImage(picture, 0, 0, w, h);
  picture.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', 0.85));
  if (!blob) throw new Error(`“${file.name}” couldn’t be prepared for upload.`);
  return { blob, w, h };
}

export async function uploadImage(supabase: SupabaseClient, file: File) {
  const { blob, w, h } = await shrink(file);
  const path = `${new Date().toLocaleDateString('en-CA').slice(0, 7)}/${crypto.randomUUID()}.${blob.type.split('/')[1]}`;
  const { error } = await supabase.storage.from('images').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
  if (error) throw new Error(`“${file.name}” didn’t upload: ${error.message}`);
  return { src: supabase.storage.from('images').getPublicUrl(path).data.publicUrl, w, h };
}
