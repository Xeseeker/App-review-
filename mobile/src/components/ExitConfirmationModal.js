import { useState } from "react";
import {
  Linking,
  Modal,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Constants from "expo-constants";
import { colors } from "../constants/theme";

const packageName = Constants.expoConfig?.android?.package || "com.xeseeker.appora";
const playStoreUrl = `https://play.google.com/store/apps/details?id=${packageName}`;
const marketUrl = `market://details?id=${packageName}`;

export default function ExitConfirmationModal({ visible, onCancel, onExit }) {
  const [actionInProgress, setActionInProgress] = useState(false);

  async function shareApp() {
    setActionInProgress(true);
    onCancel();
    try {
      await Share.share({
        message: `Discover apps with Appora: ${playStoreUrl}`,
        url: playStoreUrl,
      });
    } catch (error) {
      console.warn("Could not share Appora:", error);
    } finally {
      setActionInProgress(false);
    }
  }

  async function rateApp() {
    setActionInProgress(true);
    onCancel();
    try {
      await Linking.openURL(marketUrl);
    } catch {
      try {
        await Linking.openURL(playStoreUrl);
      } catch (error) {
        console.warn("Could not open Appora in Google Play:", error);
      }
    } finally {
      setActionInProgress(false);
    }
  }

  return (
    <Modal
      animationType="fade"
      transparent
      statusBarTranslucent
      visible={visible && !actionInProgress}
      onRequestClose={onCancel}
    >
      <View style={styles.backdrop}>
        <View accessibilityRole="alert" style={styles.dialog}>
          <Text style={styles.title}>Appora</Text>
          <Text style={styles.message}>do you want to Exit the App?</Text>

          <View style={styles.primaryActions}>
            <Pressable
              accessibilityRole="button"
              onPress={onCancel}
              style={[styles.button, styles.cancelButton]}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={onExit}
              style={[styles.button, styles.exitButton]}
            >
              <Text style={styles.exitText}>Exit</Text>
            </Pressable>
          </View>

          <View style={styles.secondaryActions}>
            <Pressable
              accessibilityRole="button"
              onPress={shareApp}
              style={[styles.button, styles.secondaryButton]}
            >
              <Text style={styles.secondaryText}>Share</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={rateApp}
              style={[styles.button, styles.secondaryButton]}
            >
              <Text style={styles.secondaryText}>Rate</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
  },
  dialog: {
    width: "100%",
    maxWidth: 380,
    padding: 22,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 8,
  },
  message: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 23,
    marginBottom: 22,
  },
  primaryActions: { flexDirection: "row", gap: 10 },
  secondaryActions: { flexDirection: "row", gap: 10, marginTop: 10 },
  button: {
    flex: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  cancelButton: { backgroundColor: "#f1f5f9" },
  exitButton: { backgroundColor: colors.brand },
  secondaryButton: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cancelText: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  exitText: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  secondaryText: { color: colors.brand, fontSize: 14, fontWeight: "700" },
});
