import React, { useRef, useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import { Text, Button, Surface } from 'react-native-paper';

interface SignaturePadProps {
  onSave: (signatureDataUrl: string) => void;
  onClear?: () => void;
  initialSignature?: string;
}

export default function SignaturePad({ onSave, onClear, initialSignature }: SignaturePadProps) {
  const { width } = useWindowDimensions();
  const canvasWidth = Math.min(width - 48, 420);
  const canvasHeight = 160;

  const canvasRef = useRef<any>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  useEffect(() => {
    if (typeof document !== 'undefined' && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = '#312e81';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Clear canvas with white background
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        // Draw guideline
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(20, canvasHeight - 35);
        ctx.lineTo(canvasWidth - 20, canvasHeight - 35);
        ctx.stroke();

        ctx.strokeStyle = '#312e81';
        ctx.lineWidth = 2.5;
      }
    }
  }, [canvasWidth]);

  const startDrawing = (e: any) => {
    if (typeof document === 'undefined' || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
    setIsDrawing(true);
    setHasDrawn(true);
  };

  const draw = (e: any) => {
    if (!isDrawing || typeof document === 'undefined' || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const handleClear = () => {
    if (typeof document !== 'undefined' && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      // Draw guideline
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(20, canvasHeight - 35);
      ctx.lineTo(canvasWidth - 20, canvasHeight - 35);
      ctx.stroke();

      ctx.strokeStyle = '#312e81';
      ctx.lineWidth = 2.5;
    }
    setHasDrawn(false);
    if (onClear) onClear();
  };

  const handleSaveSignature = () => {
    if (typeof document !== 'undefined' && canvasRef.current) {
      const canvas = canvasRef.current;
      const dataUrl = canvas.toDataURL('image/png');
      onSave(dataUrl);
    }
  };

  return (
    <Surface style={styles.container} elevation={1}>
      <Text style={styles.headerText}>✍️ Finger / Stylus Drawing Pad</Text>
      <Text style={styles.subText}>Sign your legal signature inside the box below</Text>

      <View style={[styles.canvasWrapper, { width: canvasWidth, height: canvasHeight }]}>
        {typeof document !== 'undefined' ? (
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            style={{
              width: canvasWidth,
              height: canvasHeight,
              touchAction: 'none',
              cursor: 'crosshair',
              borderRadius: 10,
            }}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
          />
        ) : null}
      </View>

      <View style={styles.buttonRow}>
        <Button
          mode="outlined"
          textColor="#dc2626"
          icon="eraser"
          style={{ flex: 1, marginRight: 8, borderColor: '#fca5a5' }}
          onPress={handleClear}
        >
          Clear
        </Button>
        <Button
          mode="contained"
          buttonColor="#312e81"
          icon="check-bold"
          disabled={!hasDrawn}
          style={{ flex: 1 }}
          onPress={handleSaveSignature}
        >
          Use Signature
        </Button>
      </View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderColor: '#cbd5e1',
    borderWidth: 1,
    alignItems: 'center',
    marginVertical: 8,
    width: '100%',
  },
  headerText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  subText: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 8,
  },
  canvasWrapper: {
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#94a3b8',
    overflow: 'hidden',
    backgroundColor: '#ffffff',
  },
  buttonRow: {
    flexDirection: 'row',
    marginTop: 10,
    width: '100%',
  },
});
