import React, { useState } from 'react';
import { View, StyleSheet, Image, TouchableOpacity, ActivityIndicator, useWindowDimensions } from 'react-native';
import { Text, Button, Surface, ProgressBar, Dialog, Portal } from 'react-native-paper';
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
  const { width } = useWindowDimensions();
  const isSmallMobile = width < 420;

  const [pickedImage, setPickedImage] = useState<PickedImageResult | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string>(currentImageUrl || '');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [sourcePickerVisible, setSourcePickerVisible] = useState(false);

  const handleOpenSourcePicker = () => {
    setErrorMessage('');
    setSuccessMessage('');
    setSourcePickerVisible(true);
  };

  const handlePickFromSource = async (source: 'gallery' | 'camera') => {
    setSourcePickerVisible(false);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const result = await ImageUploadService.pickImage(source);
      if (!result) {
        // User cancelled picker dialog without selecting
        return;
      }

      setPickedImage(result);

      if (autoUpload) {
        // Automatically start upload to Firebase Storage
        await performUpload(result);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to select image. Please try again.');
    }
  };

  const performUpload = async (imageToUpload: PickedImageResult) => {
    setIsUploading(true);
    setUploadProgress(0.15);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const finalUrl = await ImageUploadService.uploadImage(
        imageToUpload,
        storagePath,
        (progress) => {
          setUploadProgress(progress / 100);
        }
      );

      setUploadedUrl(finalUrl);
      setSuccessMessage('✓ Photo uploaded successfully.');
      onUploadSuccess(finalUrl);
    } catch (err: any) {
      setErrorMessage(err.message || 'Storage upload failed. Please try again.');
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
          {/* Actual Image Preview with aspect ratio preserved */}
          <View style={styles.imageWrapper}>
            <Image
              source={{ uri: activeDisplayUrl }}
              style={styles.previewImage}
              resizeMode="contain"
            />
            {isUploading && (
              <View style={styles.uploadingOverlay}>
                <ActivityIndicator size="large" color="#ffffff" />
                <Text style={styles.uploadingText}>Uploading to Firebase Storage...</Text>
              </View>
            )}
          </View>

          {/* File Information */}
          {pickedImage && (
            <View style={styles.fileDetailsRow}>
              <Text style={styles.fileNameText} numberOfLines={1}>
                📄 {pickedImage.fileName}
              </Text>
              <Text style={styles.fileSizeText}>
                ({((pickedImage.fileSize || 0) / (1024 * 1024)).toFixed(2)} MB)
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

          {/* Success Message Banner */}
          {successMessage ? (
            <Surface style={styles.successBox} elevation={1}>
              <Text style={styles.successText}>{successMessage}</Text>
            </Surface>
          ) : null}

          {/* Error Message Banner */}
          {errorMessage ? (
            <Surface style={styles.errorBox} elevation={1}>
              <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
            </Surface>
          ) : null}

          {/* Responsive Action Buttons */}
          <View style={[styles.actionRow, isSmallMobile ? { flexDirection: 'column', gap: 6 } : {}]}>
            <Button
              mode="outlined"
              icon="image-edit"
              textColor={buttonColor}
              disabled={isUploading}
              style={[styles.btnFlex, { borderColor: buttonColor }]}
              contentStyle={{ height: 42 }}
              onPress={handleOpenSourcePicker}
            >
              Change Photo
            </Button>

            <Button
              mode="outlined"
              icon="trash-can-outline"
              textColor="#dc2626"
              disabled={isUploading}
              style={[styles.btnFlex, { borderColor: '#fca5a5' }]}
              contentStyle={{ height: 42 }}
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
                style={styles.btnFlex}
                contentStyle={{ height: 42 }}
                onPress={handleManualUpload}
              >
                Upload Photo
              </Button>
            )}
          </View>
        </View>
      ) : (
        <View style={styles.emptyContainer}>
          <TouchableOpacity
            style={[styles.pickButton, { borderColor: buttonColor }]}
            onPress={handleOpenSourcePicker}
            disabled={isUploading}
            activeOpacity={0.7}
          >
            <Text style={{ fontSize: 28, marginBottom: 4 }}>📷</Text>
            <Text style={[styles.pickButtonText, { color: buttonColor }]}>
              {label} {required ? '*' : ''}
            </Text>
            <Text style={styles.formatNotice}>
              Choose from Gallery or Take Photo (JPG, JPEG, PNG, WEBP — Max 5MB)
            </Text>
          </TouchableOpacity>

          {errorMessage ? (
            <Surface style={[styles.errorBox, { marginTop: 8 }]} elevation={1}>
              <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
            </Surface>
          ) : null}
        </View>
      )}

      {/* Source Selection Dialog (Gallery vs Camera) */}
      <Portal>
        <Dialog visible={sourcePickerVisible} onDismiss={() => setSourcePickerVisible(false)}>
          <Dialog.Title style={{ fontWeight: 'bold', fontSize: 16, color: '#0f172a' }}>
            Select Image Source
          </Dialog.Title>
          <Dialog.Content>
            <TouchableOpacity
              style={styles.dialogOptionRow}
              onPress={() => handlePickFromSource('gallery')}
            >
              <Text style={{ fontSize: 24, marginRight: 12 }}>🖼️</Text>
              <View>
                <Text style={styles.dialogOptionTitle}>Choose from Gallery / Files</Text>
                <Text style={styles.dialogOptionSub}>Select an existing image from your device</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dialogOptionRow}
              onPress={() => handlePickFromSource('camera')}
            >
              <Text style={{ fontSize: 24, marginRight: 12 }}>📷</Text>
              <View>
                <Text style={styles.dialogOptionTitle}>Take Photo with Camera</Text>
                <Text style={styles.dialogOptionSub}>Capture a new photo with device camera</Text>
              </View>
            </TouchableOpacity>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setSourcePickerVisible(false)} textColor="#64748b">
              Cancel
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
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
    width: '100%',
  },
  pickButton: {
    width: '100%',
    paddingVertical: 18,
    paddingHorizontal: 12,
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
    textAlign: 'center',
  },
  formatNotice: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 4,
    textAlign: 'center',
  },
  previewContainer: {
    alignItems: 'center',
    width: '100%',
  },
  imageWrapper: {
    position: 'relative',
    width: '100%',
    height: 190,
    borderRadius: 12,
    backgroundColor: '#0f172a',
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
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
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
    marginTop: 8,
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
    gap: 8,
  },
  btnFlex: {
    flex: 1,
    borderRadius: 8,
  },
  successBox: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f0fdf4',
    borderColor: '#bbf7d0',
    borderWidth: 1,
    width: '100%',
    marginTop: 8,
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
    marginTop: 8,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  dialogOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  dialogOptionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  dialogOptionSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
});
