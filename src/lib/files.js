/** File helpers shared by the canvas, clipboard and image-replace flows. */

export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

export function imageDimensions(src) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () =>
      resolve({
        w: image.naturalWidth || 1200,
        h: image.naturalHeight || 800,
      });
    image.onerror = () => resolve({ w: 1200, h: 800 });
    image.src = src;
  });
}

export function cleanName(name) {
  const base = String(name || '')
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  return base ? base.slice(0, 40) : 'Image';
}

export function imageFilesFromList(list) {
  return Array.from(list || []).filter(
    (file) => file instanceof Blob && String(file.type || '').startsWith('image/'),
  );
}

/** Pulls image files out of a clipboard `paste` event, if the browser provides them. */
export function imagesFromClipboardEvent(event) {
  const data = event?.clipboardData;
  if (!data) return [];
  const files = imageFilesFromList(data.files);
  if (files.length) return files;
  const items = Array.from(data.items || []);
  return items
    .filter((item) => item.kind === 'file' && String(item.type || '').startsWith('image/'))
    .map((item) => item.getAsFile())
    .filter(Boolean);
}
