import React, { useState } from 'react';
import { View, StyleSheet, Image, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Text, Button, Surface, Chip, ProgressBar } from 'react-native-paper';
import { ImageUploadService, PickedImageResult } from '../services/imageUploadService';

interface ImagePickerUploaderProps {
  label: string;
  storagePath: string;
  currentImageUrl?: string;
  onUploadSuccess: (url: string) => void;
  onRemove?: () => void;
  buttonColor?: string;
  autoUpload?: boolean;
  required?: boolean;
}

export default function ImagePickerUploader({
  label,
  storagePath,
  currentImageUrl,
  onUploadSuccess,
  onRemove,
  buttonColor = '#4338ca',
  autoUpload = true,
  required = false,
}: ImagePickerUploaderProps) {
  const [pickedImage, setPickedImage] = useState<PickedImageResult | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string>(currentImageUrl || '');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handlePickImage = async () => {
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const result = await ImageUploadService.pickImage();
      if (!result) {
        // User cancelled picker dialog - do nothing, no error, no false success
        return;
      }

      setPickedImage(result);

      if (autoUpload) {
        // Trigger upload to Firebase Storage immediately after user selection
        await performUpload(result);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to select image. Please try again.');
    }
  };

  const performUpload = async (imageToUpload: PickedImageResult) => {
    setIsUploading(true);
    setUploadProgress(0.1);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const finalUrl = await ImageUploadService.uploadImage(
        imageToUpload.file,
        storagePath,
        (progress) => {
          setUploadProgress(progress / 100);
        }
      );

      setUploadedUrl(finalUrl);
      setSuccessMessage('✓ Photo uploaded successfully to Firebase Storage.');
      onUploadSuccess(finalUrl);
    } catch (err: any) {
      setErrorMessage(err.message || 'Firebase Storage upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleManualUpload = async () => {
    if (!pickedImage || isUploading) return;
    await performUpload(pickedImage);
  };

  const handleRemoveImage = () => {
    setPickedImage(null);
    setUploadedUrl('');
    setSuccessMessage('');
    setErrorMessage('');
    if (onRemove) {
      onRemove();
    }
  };

  const activeDisplayUrl = pickedImage?.previewUrl || uploadedUrl;

  return (
    <Surface style={styles.container} elevation={1}>
      {activeDisplayUrl ? (
        <View style={styles.previewContainer}>
          {/* Actual Image Preview */}
          <View style={styles.imageWrapper}>
            <Image source={{ uri: activeDisplayUrl }} style={styles.previewImage} resizeMode="contain" />
            {isUploading && (
              <View style={styles.uploadingOverlay}>
                <ActivityIndicator size="large" color="#ffffff" />
                <Text style={styles.uploadingText}>Uploading to Firebase Storage...</Text>
              </View>
            )}
          </View>

          {/* File details */}
          {pickedImage && (
            <View style={styles.fileDetailsRow}>
              <Text style={styles.fileNameText} numberOfLines={1}>
                📄 {pickedImage.fileName}
              </Text>
              <Text style={styles.fileSizeText}>
                ({(pickedImage.fileSize / (1024 * 1024)).toFixed(2)} MB)
              </Text>
            </View>
          )}

          {/* Upload Progress Bar */}
          {isUploading && (
            <ProgressBar
              progress={uploadProgress}
              color={buttonColor}
              style={{ width: '100%', height: 6, borderRadius: 3, marginVertical: 6 }}
            />
          )}

          {/* Success / Error Messages */}
          {successMessage ? (
            <Surface style={styles.successBox} elevation={1}>
              <Text style={styles.successText}>{successMessage}</Text>
            </Surface>
          ) : null}

          {errorMessage ? (
            <Surface style={styles.errorBox} elevation={1}>
              <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
            </Surface>
          ) : null}

          {/* Action Buttons: [Change Photo], [Remove], [Upload (if not auto)] */}
          <View style={styles.actionRow}>
            <Button
              mode="outlined"
              icon="image-edit"
              textColor={buttonColor}
              disabled={isUploading}
              style={{ flex: 1, marginRight: 6, borderColor: buttonColor }}
              onPress={handlePickImage}
            >
              Change Photo
            </Button>

            <Button
              mode="outlined"
              icon="trash-can-outline"
              textColor="#dc2626"
              disabled={isUploading}
              style={{ borderColor: '#fca5a5' }}
              onPress={handleRemoveImage}
            >
              Remove
            </Button>

            {!autoUpload && pickedImage && !uploadedUrl && (
              <Button
                mode="contained"
                buttonColor={buttonColor}
                icon="cloud-upload"
                loading={isUploading}
                disabled={isUploading}
                style={{ marginLeft: 6 }}
                onPress={handleManualUpload}
              >
                Upload
              </Button>
            )}
          </View>
        </View>
      ) : (
        <View style={styles.emptyContainer}>
          <TouchableOpacity
            style={[styles.pickButton, { borderColor: buttonColor }]}
            onPress={handlePickImage}
            disabled={isUploading}
          >
            <Text style={{ fontSize: 26, marginBottom: 4 }}>📷</Text>
            <Text style={[styles.pickButtonText, { color: buttonColor }]}>
              {label} {required ? '*' : ''}
            </Text>
            <Text style={styles.formatNotice}>
              Click to choose file (JPG, JPEG, PNG, WEBP — Max 5MB)
            </Text>
          </TouchableOpacity>

          {errorMessage ? (
            <Surface style={[styles.errorBox, { marginTop: 8 }]} elevation={1}>
              <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
            </Surface>
          ) : null}
        </View>
      )}
    </Surface>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    marginVertical: 8,
    width: '100%',
  },
  emptyContainer: {
    alignItems: 'center',
  },
  pickButton: {
    width: '100%',
    paddingVertical: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fafc',
  },
  pickButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  formatNotice: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 3,
  },
  previewContainer: {
    alignItems: 'center',
    width: '100%',
  },
  imageWrapper: {
    position: 'relative',
    width: '100%',
    height: 180,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadingText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 8,
  },
  fileDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 6,
    paddingHorizontal: 4,
  },
  fileNameText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '600',
    flex: 1,
  },
  fileSizeText: {
    fontSize: 11,
    color: '#64748b',
    marginLeft: 6,
  },
  actionRow: {
    flexDirection: 'row',
    marginTop: 10,
    width: '100%',
  },
  successBox: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
    borderWidth: 1,
    width: '100%',
    marginTop: 6,
  },
  successText: {
    color: '#16a34a',
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  errorBox: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#fef2f2',
    borderColor: '#fca5a5',
    borderWidth: 1,
    width: '100%',
    marginTop: 6,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
