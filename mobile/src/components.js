import React from 'react';
import { View, Text, Pressable, Switch, StyleSheet } from 'react-native';
import { NETWORK_COLORS } from './theme';

export function Avatar({ name, color, size = 52, theme, network }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ width: size, height: size, borderRadius: size * theme.avatarRadius, backgroundColor: color,
        alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.36 }}>{initials}</Text>
      </View>
      {network && (
        <View style={[styles.badge, { backgroundColor: NETWORK_COLORS[network] || '#888', borderColor: theme.bg }]}>
          <Text style={styles.badgeText}>{network[0]}</Text>
        </View>
      )}
    </View>
  );
}

export function Header({ title, onBack, right, theme }) {
  return (
    <View style={styles.header}>
      {onBack && (
        <Pressable onPress={onBack} hitSlop={12} style={{ marginRight: 16 }}>
          <Text style={{ fontSize: 26, color: theme.text }}>←</Text>
        </Pressable>
      )}
      <Text style={{ flex: 1, fontSize: 24, color: theme.text }} numberOfLines={1}>{title}</Text>
      {right}
    </View>
  );
}

export function SectionTitle({ children, theme }) {
  return <Text style={{ fontSize: 18, color: theme.text, marginTop: 28, marginBottom: 10, marginHorizontal: 20 }}>{children}</Text>;
}

export function Group({ children, theme }) {
  return <View style={{ backgroundColor: theme.surface, borderRadius: 20, overflow: 'hidden', marginHorizontal: 12 }}>{children}</View>;
}

export function Row({ title, subtitle, value, onPress, theme, danger, last }) {
  return (
    <Pressable onPress={onPress} style={[styles.row, !last && { borderBottomWidth: 2, borderBottomColor: theme.bg }]}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, color: danger ? theme.danger : theme.text }}>{title}</Text>
        {subtitle ? <Text style={{ fontSize: 14, color: theme.muted, marginTop: 3 }}>{subtitle}</Text> : null}
      </View>
      {value ? <Text style={{ color: theme.accent, fontSize: 15, marginLeft: 12 }}>{value}</Text> : null}
    </Pressable>
  );
}

export function ToggleRow({ title, subtitle, value, onChange, theme, disabled, last }) {
  return (
    <View style={[styles.row, !last && { borderBottomWidth: 2, borderBottomColor: theme.bg }, disabled && { opacity: 0.45 }]}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={{ fontSize: 16, color: theme.text }}>{title}</Text>
        {subtitle ? <Text style={{ fontSize: 14, color: theme.muted, marginTop: 3 }}>{subtitle}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onChange} disabled={disabled}
        trackColor={{ true: theme.accent, false: theme.divider }} thumbColor="#fff" />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, minHeight: 60 },
  badge: { position: 'absolute', right: -2, bottom: -2, width: 20, height: 20, borderRadius: 10, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
});
