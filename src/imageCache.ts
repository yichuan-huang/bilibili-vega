import FastImage from '@amazon-devices/react-native-fast-image';

// Drop decoded pixels only. Disk entries still follow the server's cache headers.
export async function clearDecodedImages() {
  try {
    await FastImage.clearMemoryCache();
  } catch {
    console.warn('Image cleanup unavailable');
  }
}
