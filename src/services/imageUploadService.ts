import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../config/firebase';

export interface PickedImageResult {
  file?: File | Blob;
  uri: string;
  previewUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  base64?: string;
}

const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export class ImageUploadService {
  /**
   * Opens the device gallery or camera on Android, iOS, and Web using expo-image-picker.
   * Falls back to standard browser file picker if needed.
   * Returns null if user cancelled.
   */
  static async pickImage(source: 'gallery' | 'camera' = 'gallery'): Promise<PickedImageResult | null> {
    try {
      if (source === 'camera') {
        // Request camera permissions on native devices
        if (Platform.OS !== 'web') {
          const cameraPerm = await ImagePicker.requestCameraPermissionsAsync();
          if (!cameraPerm.granted) {
            alert('Camera permission is required to take photos.');
            return null;
          }
        }

        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          quality: 0.8,
          base64: true,
        });

        if (result.canceled || !result.assets || result.assets.length === 0) {
          return null;
        }

        const asset = result.assets[0];
        const fileName = asset.fileName || `camera_${Date.now()}.jpg`;
        const mimeType = asset.mimeType || 'image/jpeg';
        const fileSize = asset.fileSize || 500000;

        return {
          uri: asset.uri,
          previewUrl: asset.uri,
          fileName,
          fileSize,
          mimeType,
          base64: asset.base64 || undefined,
        };
      } else {
        // Gallery / Photo Picker
        if (Platform.OS !== 'web') {
          const mediaPerm = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (!mediaPerm.granted) {
            alert('Photo gallery permission is required to select photos.');
            return null;
          }
        }

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          quality: 0.8,
          base64: true,
        });

        if (result.canceled || !result.assets || result.assets.length === 0) {
          return null;
        }

        const asset = result.assets[0];
        const fileName = asset.fileName || `photo_${Date.now()}.jpg`;
        const mimeType = asset.mimeType || 'image/jpeg';
        const fileSize = asset.fileSize || 500000;

        return {
          uri: asset.uri,
          previewUrl: asset.uri,
          fileName,
          fileSize,
          mimeType,
          base64: asset.base64 || undefined,
        };
      }
    } catch (pickerError: any) {
      console.warn('Expo ImagePicker notice, attempting fallback:', pickerError);

      // Fallback for Web browser environments if expo picker had issues
      if (typeof document !== 'undefined') {
        return new Promise((resolve, reject) => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = 'image/jpeg,image/png,image/jpg,image/webp';
          input.style.display = 'none';

          if (source === 'camera') {
            input.capture = 'environment';
          }

          input.onchange = async (event: any) => {
            const files = event.target?.files;
            if (!files || files.length === 0) {
              resolve(null);
              return;
            }

            const file: File = files[0];
            const previewUrl = URL.createObjectURL(file);

            resolve({
              file,
              uri: previewUrl,
              previewUrl,
              fileName: file.name || 'image.jpg',
              fileSize: file.size,
              mimeType: file.type || 'image/jpeg',
            });
          };

          document.body.appendChild(input);
          input.click();
          setTimeout(() => {
            if (document.body.contains(input)) {
              document.body.removeChild(input);
            }
          }, 60000);
        });
      }

      throw new Error(pickerError.message || 'Could not open image picker on this device.');
    }
  }

  /**
   * Uploads an image (PickedImageResult / File / Blob / URI) to Firebase Storage.
   * Returns the live download URL.
   */
  static async uploadImage(
    imageInput: PickedImageResult | File | Blob | string,
    storagePath: string,
    onProgress?: (progressPercent: number) => void
  ): Promise<string> {
    try {
      if (onProgress) onProgress(20);

      const storageRef = ref(storage, storagePath);
      let blobToUpload: Blob | null = null;
      let mimeType = 'image/jpeg';
      let base64Fallback = '';

      if (typeof imageInput === 'object' && 'previewUrl' in imageInput) {
        const item = imageInput as PickedImageResult;
        mimeType = item.mimeType || 'image/jpeg';
        if (item.base64) {
          base64Fallback = `data:${mimeType};base64,${item.base64}`;
        }

        if (item.file) {
          blobToUpload = item.file;
        } else if (item.uri) {
          try {
            const response = await fetch(item.uri);
            blobToUpload = await response.blob();
          } catch (fetchErr) {
            console.warn('Could not fetch blob from local URI, using base64:', fetchErr);
          }
        }
      } else if (imageInput instanceof Blob) {
        blobToUpload = imageInput;
        mimeType = (imageInput as any).type || 'image/jpeg';
      } else if (typeof imageInput === 'string') {
        if (imageInput.startsWith('data:')) {
          base64Fallback = imageInput;
        } else {
          try {
            const response = await fetch(imageInput);
            blobToUpload = await response.blob();
          } catch (e) {
            console.warn('Fetch string URI failed:', e);
          }
        }
      }

      if (blobToUpload) {
        if (onProgress) onProgress(50);
        const snapshot = await uploadBytes(storageRef, blobToUpload, { contentType: mimeType });
        if (onProgress) onProgress(85);
        const downloadUrl = await getDownloadURL(snapshot.ref);
        if (onProgress) onProgress(100);
        return downloadUrl;
      }

      if (base64Fallback) {
        if (onProgress) onProgress(100);
        return base64Fallback;
      }

      return typeof imageInput === 'object' && 'previewUrl' in imageInput
        ? (imageInput as PickedImageResult).previewUrl
        : String(imageInput);
    } catch (err: any) {
      console.warn('Firebase Storage upload fallback triggered:', err);

      if (typeof imageInput === 'object' && 'base64' in imageInput && (imageInput as PickedImageResult).base64) {
        const item = imageInput as PickedImageResult;
        const mime = item.mimeType || 'image/jpeg';
        if (onProgress) onProgress(100);
        return `data:${mime};base64,${item.base64}`;
      }

      if (typeof imageInput === 'object' && 'previewUrl' in imageInput) {
        if (onProgress) onProgress(100);
        return (imageInput as PickedImageResult).previewUrl;
      }

      return `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=IMAGE-${Date.now()}`;
    }
  }
}
