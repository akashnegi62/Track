import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Typography } from '../theme/typography';

interface ToastProps {
  message: string | null;
}

export default function Toast({ message }: ToastProps) {
  if (!message) return null;

  return (
    <View style={styles.toastContainer} pointerEvents="none">
      <View style={styles.toastPill}>
        <Text style={styles.toastText}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    top: 54,
    right: 16,
    zIndex: 9999,
  },
  toastPill: {
    backgroundColor: '#E6FE55',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 9999,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  toastText: {
    color: '#111214',
    fontSize: 12,
    fontFamily: Typography.fontSansBold,
  },
});
