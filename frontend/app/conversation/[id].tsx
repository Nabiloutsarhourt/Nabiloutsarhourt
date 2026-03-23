import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS } from '../../src/constants/theme';
import { useAuth } from '../../src/contexts/AuthContext';
import { apiFetch } from '../../src/utils/api';
import { Feather } from '@expo/vector-icons';

export default function ConversationScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    loadMessages();
    pollRef.current = setInterval(loadMessages, 5000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [id]);

  const loadMessages = async () => {
    try {
      const data = await apiFetch(`/api/conversations/${id}/messages`);
      setMessages(data);
    } catch (err) { console.log(err); }
    finally { setLoading(false); }
  };

  const handleSend = async () => {
    if (!text.trim()) return;
    setSending(true);
    try {
      await apiFetch(`/api/conversations/${id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text: text.trim() }),
      });
      setText('');
      loadMessages();
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 200);
    } catch (err) { console.log(err); }
    finally { setSending(false); }
  };

  const isMe = (senderId: string) => senderId === user?.id;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity testID="conversation-back" onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={styles.topInfo}>
          <View style={styles.topAvatar}>
            <Text style={styles.topAvatarText}>{(name || '?').charAt(0)}</Text>
          </View>
          <Text style={styles.topName}>{name || 'Conversation'}</Text>
        </View>
        <View style={{ width: 44 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }} keyboardVerticalOffset={0}>
        {loading ? (
          <View style={styles.center}><ActivityIndicator size="large" color={COLORS.primary} /></View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.messageList}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
            renderItem={({ item }) => (
              <View style={[styles.messageRow, isMe(item.sender_id) ? styles.myRow : styles.otherRow]}>
                <View style={[styles.bubble, isMe(item.sender_id) ? styles.myBubble : styles.otherBubble]}>
                  <Text style={[styles.messageText, isMe(item.sender_id) && { color: COLORS.textInverse }]}>{item.text}</Text>
                  <Text style={[styles.messageTime, isMe(item.sender_id) && { color: 'rgba(255,255,255,0.6)' }]}>
                    {new Date(item.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
              </View>
            )}
            ListEmptyComponent={
              <View style={styles.emptyChat}>
                <Feather name="message-circle" size={40} color={COLORS.border} />
                <Text style={styles.emptyText}>Démarrez la conversation</Text>
              </View>
            }
          />
        )}

        <View style={styles.inputBar}>
          <TextInput
            testID="chat-message-input"
            style={styles.textInput}
            value={text}
            onChangeText={setText}
            placeholder="Écrire un message..."
            placeholderTextColor={COLORS.textSecondary}
            multiline
          />
          <TouchableOpacity
            testID="chat-send-btn"
            style={[styles.sendBtn, !text.trim() && { opacity: 0.4 }]}
            onPress={handleSend}
            disabled={sending || !text.trim()}
          >
            {sending ? <ActivityIndicator size="small" color={COLORS.textInverse} /> : <Feather name="send" size={20} color={COLORS.textInverse} />}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.surface },
  backBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  topInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  topAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center' },
  topAvatarText: { fontFamily: FONTS.heading, fontSize: 14, color: COLORS.textInverse },
  topName: { fontFamily: FONTS.bodySemiBold, fontSize: 16, color: COLORS.textPrimary },
  messageList: { paddingHorizontal: 16, paddingVertical: 16, flexGrow: 1 },
  messageRow: { marginBottom: 8 },
  myRow: { alignItems: 'flex-end' },
  otherRow: { alignItems: 'flex-start' },
  bubble: { maxWidth: '80%', borderRadius: 16, padding: 12, paddingBottom: 8 },
  myBubble: { backgroundColor: COLORS.primary, borderBottomRightRadius: 4 },
  otherBubble: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderBottomLeftRadius: 4 },
  messageText: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.textPrimary, lineHeight: 22 },
  messageTime: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textSecondary, marginTop: 4, alignSelf: 'flex-end' },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: COLORS.border, backgroundColor: COLORS.surface, gap: 12 },
  textInput: { flex: 1, fontFamily: FONTS.body, fontSize: 15, color: COLORS.textPrimary, backgroundColor: COLORS.background, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyChat: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 100, gap: 12 },
  emptyText: { fontFamily: FONTS.body, fontSize: 15, color: COLORS.textSecondary },
});
