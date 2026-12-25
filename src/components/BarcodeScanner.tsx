import React, { useEffect, useRef, useState } from 'react';
import {
  AppState,
  KeyboardAvoidingView,
  Linking,
  PermissionsAndroid,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Camera, CameraApi } from 'react-native-camera-kit';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../theme';
import { TextField } from './TextField';

type Props = {
  /** Called once with the scanned or typed code. */
  onCode: (code: string) => void;
  /** Shows an "Add without a barcode" link when given. */
  onSkip?: () => void;
  onClose: () => void;
};

export function BarcodeScanner({ onCode, onSkip, onClose }: Props) {
  const insets = useSafeAreaInsets();
  // The camera library crashes in development unless it is given a ref.
  const camera = useRef<CameraApi>(null);
  const done = useRef(false);
  const [access, setAccess] = useState<'asking' | 'ok' | 'denied'>(
    Platform.OS === 'android' ? 'asking' : 'ok',
  );
  const [typed, setTyped] = useState('');

  useEffect(() => {
    if (Platform.OS === 'android') {
      PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA).then(
        result => setAccess(result === 'granted' ? 'ok' : 'denied'),
        () => setAccess('denied'),
      );
      return;
    }
    // On iPhone the camera view asks for access itself. Check on opening, and
    // again when the app becomes active, which includes closing that prompt.
    const check = async () => {
      const status = await camera.current
        ?.checkDeviceCameraAuthorizationStatus()
        .catch(() => undefined);
      if (status === false) setAccess('denied');
    };
    check();
    const subscription = AppState.addEventListener(
      'change',
      state => state === 'active' && check(),
    );
    return () => subscription.remove();
  }, []);

  const submit = (code: string) => {
    // The camera keeps reporting the same code, so only use the first.
    if (done.current || !code.trim()) return;
    done.current = true;
    onCode(code);
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Text style={styles.title}>Scan barcode</Text>
        <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button">
          <Text style={styles.close}>Close</Text>
        </Pressable>
      </View>

      <View style={styles.cameraArea}>
        {access === 'ok' && (
          <Camera
            testID="camera"
            ref={camera}
            style={styles.camera}
            scanBarcode
            showFrame
            frameColor="white"
            laserColor="red"
            barcodeFrameSize={{ width: 300, height: 160 }}
            onReadCode={event => submit(event.nativeEvent.codeStringValue)}
          />
        )}
        {access === 'denied' && (
          <View style={styles.denied}>
            <Text style={styles.deniedText}>
              Camera access is off. Allow it in your phone settings to scan, or
              type the code below.
            </Text>
            <Pressable
              onPress={() => Linking.openSettings()}
              accessibilityRole="button"
              style={styles.button}
            >
              <Text style={styles.buttonText}>Open settings</Text>
            </Pressable>
          </View>
        )}
      </View>

      <View style={[styles.panel, { paddingBottom: insets.bottom || 16 }]}>
        <TextField
          label="Or type the code"
          placeholder="Number under the barcode"
          value={typed}
          onChangeText={setTyped}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={() => submit(typed)}
        />
        <Pressable
          testID="find-code"
          onPress={() => submit(typed)}
          disabled={!typed.trim()}
          accessibilityRole="button"
          style={[styles.button, !typed.trim() && styles.dimmed]}
        >
          <Text style={styles.buttonText}>Find item</Text>
        </Pressable>
        {onSkip && (
          <Pressable
            testID="skip-barcode"
            onPress={onSkip}
            accessibilityRole="button"
            style={styles.skip}
          >
            <Text style={styles.skipText}>Add without a barcode</Text>
          </Pressable>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  close: { fontSize: 16, fontWeight: '600', color: colors.primary },
  cameraArea: { flex: 1, backgroundColor: '#000', overflow: 'hidden' },
  camera: { flex: 1 },
  denied: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  deniedText: {
    color: colors.white,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  panel: { padding: spacing.lg },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  dimmed: { opacity: 0.5 },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  skip: { alignItems: 'center', paddingVertical: spacing.md },
  skipText: { color: colors.primary, fontSize: 15, fontWeight: '600' },
});
