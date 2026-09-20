// Image Upload Service — uses MongoDB Atlas API server instead of Firebase Storage
import * as ImagePicker from 'expo-image-picker';
import { ApiService } from './apiService';

export interface PickedImageResult {
  uri: string;
  previewUrl?: string;
  width?: number;
  height?: number;
  base64?: string;
  fileName?: string;
  fileSize?: number;
}

export const ImageUploadService = {
  requestPermissions: async (): Promise<boolean> => {
    try {
      const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
      const { status: mediaStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      return cameraStatus === 'granted' && mediaStatus === 'granted';
    } catch {
      return false;
    }
  },

  pickImage: async (source: 'gallery' | 'camera'): Promise<PickedImageResult | null> => {
    try {
      let result: ImagePicker.ImagePickerResult;

      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      };

      if (source === 'camera') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          throw new Error('Camera permission is required to take photos.');
        }
        result = await ImagePicker.launchCameraAsync(options);
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          throw new Error('Photo gallery permission is required to select photos.');
        }
        result = await ImagePicker.launchImageLibraryAsync(options);
      }

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return null;
      }

      const asset = result.assets[0];
      return {
        uri: asset.uri,
        previewUrl: asset.uri,
        width: asset.width,
        height: asset.height,
        fileName: asset.fileName || 'photo.jpg',
        fileSize: asset.fileSize || 0,
      };
    } catch (err: any) {
      throw new Error(err.message || 'Failed to select photo.');
    }
  },

  uploadImage: async (
    image: PickedImageResult,
    storagePath: string,
    onProgress?: (progress: number) => void
  ): Promise<string> => {
    const fileName = image.fileName || `${Date.now()}_photo.jpg`;
    const mimeType = image.uri.endsWith('.png') ? 'image/png' : 'image/jpeg';
    onProgress?.(25);
    const result: any = await ApiService.uploadImage(image.uri, fileName, mimeType);
    onProgress?.(100);
    if (!result.success || !result.url) {
      throw new Error(result.message || 'Image upload failed. Server error.');
    }
    return result.url;
  },
};

export const uploadImageToStorage = async (
  fileUri: string,
  storagePath: string,
  onProgress?: (progress: number) => void
): Promise<string | null> => {
  try {
    const fileName = `${Date.now()}_${storagePath.replace(/\//g, '_')}`;
    const mimeType = fileUri.endsWith('.png') ? 'image/png' : fileUri.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg';
    onProgress?.(10);
    const result = await ApiService.uploadImage(fileUri, fileName, mimeType);
    onProgress?.(100);
    return result.success && result.url ? result.url : null;
  } catch (err) {
    console.error('Image upload failed:', err);
    return null;
  }
};

export const deleteImageFromStorage = async (_url: string): Promise<void> => {
  // Retained for interface compatibility
};
