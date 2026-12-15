import { Dumbbell, Home, Map, User } from 'lucide-react-native';
import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ThemeColors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { TabId } from '../types';

interface FloatingNavProps {
  activeTab: TabId;
  colors: ThemeColors;
  onSelectTab: (tab: TabId) => void;
}

const NAV_ITEMS: { id: TabId; label: string; icon: any }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'maps', label: 'Maps', icon: Map },
  { id: 'workout', label: 'Work', icon: Dumbbell },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function FloatingNav({ activeTab, colors, onSelectTab }: FloatingNavProps) {
  return (
    <View style={styles.dockWrapper} pointerEvents="box-none">
      <View
        style={[
          styles.dockContainer,
          {
            backgroundColor: colors.dockBg,
            borderColor: colors.dockBorder,
            ...Platform.select({
              ios: {
                shadowColor: colors.isDark ? '#000000' : '#111214',
                shadowOffset: { width: 0, height: 16 },
                shadowOpacity: colors.isDark ? 0.65 : 0.14,
                shadowRadius: 28,
              },
              android: {
                elevation: 12,
              },
            }),
          },
        ]}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.8}
              onPress={() => onSelectTab(item.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              style={[
                styles.navItem,
                isActive && [
                  styles.navItemActive,
                  {
                    backgroundColor: colors.volt,
                    shadowColor: colors.volt,
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.35,
                    shadowRadius: 10,
                  },
                ],
              ]}
            >
              <Icon
                size={18}
                color={isActive ? '#111214' : colors.textSecondary}
                strokeWidth={isActive ? 2.6 : 2}
              />
              <Text
                style={[
                  styles.navLabel,
                  {
                    color: isActive ? '#111214' : colors.textSecondary,
                    fontFamily: isActive ? Typography.fontSansSemiBold : Typography.fontSansMedium,
                  },
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dockWrapper: {
    position: 'absolute',
    bottom: 16,
    left: 12,
    right: 12,
    alignItems: 'center',
    zIndex: 40,
  },
  dockContainer: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 6,
    borderRadius: 9999,
    borderWidth: 1,
  },
  navItem: {
    flex: 1,
    minHeight: 46,
    borderRadius: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    gap: 6,
  },
  navItemActive: {
    elevation: 4,
  },
  navLabel: {
    fontSize: 12,
    letterSpacing: -0.2,
  },
});
