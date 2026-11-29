import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, useColorScheme, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { api, loadServerUrl } from './src/api';
import { makeTheme } from './src/theme';
import { InboxScreen, ChatScreen, SettingsScreen } from './src/screens';

const DEFAULT_SETTINGS = {
  followSystem: false, darkMode: false, palette: 'Beeper', bubbleStyle: 'Default',
  wallpaper: 'None', avatarShape: 'Circle', preferences: {},
};

export default function App() {
  const systemScheme = useColorScheme();
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [conversations, setConversations] = useState([]);
  const [error, setError] = useState(null);
  // Simple stack navigation: { name: 'inbox' | 'chat' | 'settings', conversation? }
  const [route, setRoute] = useState({ name: 'inbox' });

  const refresh = useCallback(async () => {
    try {
      const s = await api.state();
      setSettings(s.settings);
      setConversations(s.conversations);
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => { loadServerUrl().then(() => setReady(true)); }, []);

  // Android hardware back button returns to the inbox.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (route.name === 'inbox') return false;
      setRoute({ name: 'inbox' });
      return true;
    });
    return () => sub.remove();
  }, [route.name]);

  const updateSettings = async (patch) => {
    // Optimistic update, then sync with the server.
    setSettings((s) => ({ ...s, ...patch, preferences: { ...s.preferences, ...(patch.preferences || {}) } }));
    try { setSettings(await api.updateSettings(patch)); } catch (e) { setError(e.message); }
  };

  const resetSettings = async () => {
    try { setSettings(await api.resetSettings()); } catch (e) { setError(e.message); }
  };

  const theme = makeTheme(settings, systemScheme);
  const goInbox = () => { setRoute({ name: 'inbox' }); refresh(); };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
        <StatusBar style={theme.dark ? 'light' : 'dark'} />
        {!ready ? <View /> : route.name === 'chat' ? (
          <ChatScreen theme={theme} conversation={route.conversation} onBack={goInbox} />
        ) : route.name === 'settings' ? (
          <SettingsScreen theme={theme} settings={settings} updateSettings={updateSettings}
            resetSettings={resetSettings} onBack={goInbox} onServerChanged={refresh} />
        ) : (
          <InboxScreen theme={theme} conversations={conversations} refresh={refresh} error={error}
            openChat={(c) => setRoute({ name: 'chat', conversation: c })}
            openSettings={() => setRoute({ name: 'settings' })} />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
