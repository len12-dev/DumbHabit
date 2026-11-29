import React, { useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, FlatList, Pressable, TextInput, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { api, getServerUrl, setServerUrl } from './api';
import { Avatar, Header, SectionTitle, Group, Row, ToggleRow } from './components';
import { PALETTES } from './theme';

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const y = new Date(today); y.setDate(today.getDate() - 1);
  return d.toDateString() === y.toDateString() ? 'Yesterday' : d.toLocaleDateString();
}

function usePolling(fn, ms) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    ref.current();
    const t = setInterval(() => ref.current(), ms);
    return () => clearInterval(t);
  }, [ms]);
}

// ---------- Inbox ----------

export function InboxScreen({ theme, conversations, refresh, openChat, openSettings, error }) {
  const [tab, setTab] = useState('inbox');
  usePolling(refresh, 4000);
  const list = conversations.filter((c) => (tab === 'archive' ? c.archived : !c.archived));

  const onLongPress = (c) => {
    Alert.alert(c.name, undefined, [
      { text: c.archived ? 'Unarchive' : 'Archive', onPress: () => api.updateConversation(c.id, { archived: !c.archived }).then(refresh) },
      { text: c.muted ? 'Unmute' : 'Mute', onPress: () => api.updateConversation(c.id, { muted: !c.muted }).then(refresh) },
      { text: c.pinned ? 'Unpin' : 'Pin', onPress: () => api.updateConversation(c.id, { pinned: !c.pinned }).then(refresh) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <View style={{ flex: 1 }}>
      <Header title={tab === 'archive' ? 'Archive' : 'Inbox'} theme={theme}
        right={<Pressable onPress={openSettings} hitSlop={12}><Text style={{ fontSize: 24, color: theme.text }}>⚙︎</Text></Pressable>} />
      {error ? <Text style={{ color: theme.danger, marginHorizontal: 20, marginBottom: 8 }}>
        Server unreachable ({getServerUrl()}). Check the address in Settings.</Text> : null}
      <FlatList
        data={list}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ paddingBottom: 110 }}
        ListEmptyComponent={<Text style={{ color: theme.muted, textAlign: 'center', marginTop: 40 }}>No conversations</Text>}
        renderItem={({ item: c }) => (
          <Pressable onPress={() => openChat(c)} onLongPress={() => onLongPress(c)}
            style={({ pressed }) => ({ flexDirection: 'row', paddingHorizontal: 18, paddingVertical: 14,
              backgroundColor: pressed ? theme.surface : 'transparent' })}>
            <Avatar name={c.name} color={c.color} network={c.network} theme={theme} />
            <View style={{ flex: 1, marginLeft: 14, borderBottomWidth: 1, borderBottomColor: theme.divider, paddingBottom: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ flex: 1, fontSize: 17, color: theme.text, fontWeight: c.unread ? '700' : '400' }} numberOfLines={1}>
                  {c.pinned ? '📌 ' : ''}{c.name}{c.muted ? ' 🔕' : ''}
                </Text>
                <Text style={{ color: theme.muted, fontSize: 13, marginLeft: 8 }}>{formatTime(c.updatedAt)}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <Text style={{ flex: 1, color: theme.muted, fontSize: 15 }} numberOfLines={2}>
                  {c.lastMessage ? (c.lastMessage.from === 'me' ? 'You: ' : '') + c.lastMessage.text : ''}
                </Text>
                {c.unread > 0 && (
                  <View style={{ backgroundColor: c.muted ? theme.divider : theme.accent, borderRadius: 12,
                    minWidth: 24, height: 24, paddingHorizontal: 7, alignItems: 'center', justifyContent: 'center', marginLeft: 8 }}>
                    <Text style={{ color: c.muted ? theme.text : '#fff', fontSize: 13, fontWeight: '600' }}>{c.unread}</Text>
                  </View>
                )}
              </View>
            </View>
          </Pressable>
        )}
      />
      <View style={{ position: 'absolute', bottom: 20, alignSelf: 'center', flexDirection: 'row',
        backgroundColor: theme.surface, borderRadius: 30, padding: 6, elevation: 4,
        shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } }}>
        {[['inbox', '📥'], ['archive', '🗄️']].map(([key, icon]) => (
          <Pressable key={key} onPress={() => setTab(key)} style={{ paddingHorizontal: 26, paddingVertical: 10,
            borderRadius: 24, backgroundColor: tab === key ? theme.divider : 'transparent' }}>
            <Text style={{ fontSize: 20 }}>{icon}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// ---------- Chat ----------

export function ChatScreen({ theme, conversation, onBack }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const listRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const c = await api.conversation(conversation.id);
      setMessages(c.messages);
      if (c.unread) api.updateConversation(conversation.id, { read: true }).catch(() => {});
    } catch {}
  }, [conversation.id]);
  usePolling(load, 2000);

  const send = async () => {
    const t = text.trim();
    if (!t) return;
    setText('');
    try {
      const msg = await api.send(conversation.id, t);
      setMessages((m) => [...m, msg]);
    } catch (e) {
      Alert.alert('Message not sent', e.message);
      setText(t);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 }}>
        <Pressable onPress={onBack} hitSlop={12}><Text style={{ fontSize: 26, color: theme.text }}>←</Text></Pressable>
        <View style={{ marginLeft: 14 }}><Avatar name={conversation.name} color={conversation.color} size={40} theme={theme} /></View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={{ fontSize: 18, color: theme.text }} numberOfLines={1}>{conversation.name}</Text>
          <Text style={{ fontSize: 13, color: theme.muted }}>{conversation.network}</Text>
        </View>
      </View>
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        contentContainerStyle={{ padding: 12 }}
        renderItem={({ item: m }) => {
          const mine = m.from === 'me';
          return (
            <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '80%', marginVertical: 4,
              backgroundColor: mine ? theme.accent : theme.themBubble, borderRadius: theme.bubbleRadius,
              paddingHorizontal: 16, paddingVertical: 10 }}>
              <Text style={{ color: mine ? '#fff' : theme.text, fontSize: 16 }}>{m.text}</Text>
              <Text style={{ color: mine ? '#ffffffaa' : theme.muted, fontSize: 11, marginTop: 4, alignSelf: 'flex-end' }}>
                {formatTime(m.createdAt)}</Text>
            </View>
          );
        }}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 10 }}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={`Send a ${conversation.network} message`}
          placeholderTextColor={theme.muted}
          style={{ flex: 1, backgroundColor: theme.surface, color: theme.text, borderRadius: 28,
            paddingHorizontal: 20, paddingVertical: 12, fontSize: 16 }}
          onSubmitEditing={send}
          returnKeyType="send"
          multiline
        />
        <Pressable onPress={send} style={{ marginLeft: 8, backgroundColor: theme.accent, width: 48, height: 48,
          borderRadius: 24, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 20 }}>➤</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

// ---------- Settings ----------

const PREFS = [
  ['Incognito Mode', [
    ['dontSendReadReceipts', "Don't send read receipts"],
    ['showTyping', "Show recipients I'm typing"],
  ]],
  ['General', [
    ['muteInAppSounds', 'Mute In-App Sounds', 'Sounds for sending & receiving messages and reactions'],
    ['immediateReplyExit', 'Immediate reply exit', 'Close the thread view when sending a reply'],
    ['useSystemFont', 'Use system font', "Use your device's system font"],
    ['showDeletedMessages', 'Show deleted messages', 'Display "Message Deleted" placeholder bubbles in chats'],
    ['twoPaneLayout', 'Enable two-pane layout', 'Enable two-pane layout on supported pages in landscape'],
    ['quickConversationSwitcher', 'Quick conversation switcher', 'Add a quick conversation switcher to the bottom of conversations'],
  ]],
  ['Inbox', [
    ['dmsOnlyInUnanswered', 'DMs only in Unanswered', 'The Unanswered filter will exclude group chats'],
    ['readOnArchive', 'Read on archive', 'Mark unread chats as read when archived'],
    ['archiveOnReminder', 'Archive chat when setting a reminder'],
  ]],
  ['Notifications', [
    ['notifyOnMessageRequest', 'Notify on Message Request', 'Show a notification when somebody tries to start a chat with you'],
    ['reactionNotificationsDMs', 'Reaction notifications in DMs'],
    ['reactionNotificationsGroups', 'Reaction notifications in groups'],
    ['autoCopyOtpCodes', 'Auto-copy OTP codes'],
  ]],
  ['Media', [
    ['autoDownload', 'Auto-download'],
    ['autoDownloadOnWifi', 'Only auto-download on Wi-Fi'],
    ['alwaysAutoDownloadInApp', 'Always auto-download in-app', 'Always auto-download while viewing media in the conversation'],
    ['saveCameraPhotos', 'Save camera photos to gallery'],
    ['dataSaving', 'Data saving mode', 'Compress images and video before sending'],
    ['pauseBackgroundAudio', 'Pause background audio', 'Pause audio messages when the screen is turned off or the app is backgrounded'],
  ]],
];

function cycle(list, current) {
  return list[(list.indexOf(current) + 1) % list.length];
}

export function SettingsScreen({ theme, settings, updateSettings, resetSettings, onBack, onServerChanged }) {
  const [url, setUrl] = useState(getServerUrl());
  const prefs = settings.preferences;
  const setPref = (k, v) => updateSettings({ preferences: { [k]: v } });

  return (
    <View style={{ flex: 1 }}>
      <Header title="Settings" onBack={onBack} theme={theme} />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <SectionTitle theme={theme}>Theme Settings</SectionTitle>
        <Group theme={theme}>
          <ToggleRow theme={theme} title="Follow system" subtitle="Display light or dark theme based on device settings"
            value={settings.followSystem} onChange={(v) => updateSettings({ followSystem: v })} />
          <ToggleRow theme={theme} title="Dark mode" subtitle="Always display dark theme" disabled={settings.followSystem}
            value={settings.darkMode} onChange={(v) => updateSettings({ darkMode: v })} />
          <Row theme={theme} last title="Color Palette" subtitle="Colors used throughout the entire app" value={settings.palette}
            onPress={() => updateSettings({ palette: cycle(Object.keys(PALETTES), settings.palette) })} />
        </Group>

        <SectionTitle theme={theme}>Chat Customizations</SectionTitle>
        <Group theme={theme}>
          <Row theme={theme} title="Message bubbles" value={settings.bubbleStyle}
            onPress={() => updateSettings({ bubbleStyle: cycle(['Default', 'Rounded', 'Sharp'], settings.bubbleStyle) })} />
          <Row theme={theme} title="Wallpaper" value={settings.wallpaper}
            onPress={() => updateSettings({ wallpaper: cycle(['None', 'Dots', 'Waves', 'Gradient'], settings.wallpaper) })} />
          <Row theme={theme} last title="Avatar shape" value={settings.avatarShape}
            onPress={() => updateSettings({ avatarShape: cycle(['Circle', 'Rounded square'], settings.avatarShape) })} />
        </Group>

        <View style={{ height: 20 }} />
        <Group theme={theme}>
          <Row theme={theme} last danger title="Reset to defaults"
            subtitle="Restore the default theme, colors, wallpaper, and message bubbles"
            onPress={() => Alert.alert('Reset to defaults?', undefined, [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Reset', style: 'destructive', onPress: resetSettings },
            ])} />
        </Group>

        <SectionTitle theme={theme}>Reading experience</SectionTitle>
        <Group theme={theme}>
          <Row theme={theme} title="Layout" value={prefs.readingExperience}
            onPress={() => setPref('readingExperience', prefs.readingExperience === 'Pro' ? 'Minimal' : 'Pro')} />
          <ToggleRow theme={theme} title="Show network icons" value={prefs.showNetworkIcons} onChange={(v) => setPref('showNetworkIcons', v)} />
          <ToggleRow theme={theme} last title="Colorize network icons" value={prefs.colorizeNetworkIcons} onChange={(v) => setPref('colorizeNetworkIcons', v)} />
        </Group>

        {PREFS.map(([section, items]) => (
          <View key={section}>
            <SectionTitle theme={theme}>{section}</SectionTitle>
            <Group theme={theme}>
              {items.map(([key, title, subtitle], i) => (
                <ToggleRow key={key} theme={theme} title={title} subtitle={subtitle} last={i === items.length - 1}
                  value={prefs[key]} onChange={(v) => setPref(key, v)} />
              ))}
            </Group>
          </View>
        ))}

        <SectionTitle theme={theme}>Server</SectionTitle>
        <Group theme={theme}>
          <View style={{ padding: 16 }}>
            <TextInput value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url"
              style={{ color: theme.text, fontSize: 16, borderBottomWidth: 1, borderBottomColor: theme.divider, paddingVertical: 6 }} />
            <Pressable onPress={async () => { await setServerUrl(url); onServerChanged(); }}
              style={{ marginTop: 12, alignSelf: 'flex-start', backgroundColor: theme.accent, borderRadius: 20,
                paddingHorizontal: 18, paddingVertical: 8 }}>
              <Text style={{ color: '#fff' }}>Save</Text>
            </Pressable>
          </View>
        </Group>
      </ScrollView>
    </View>
  );
}
