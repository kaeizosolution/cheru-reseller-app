import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Header from '../../components/Header';
import ScreenWrapper from '../../components/ScreenWrapper';
import {fp, hp, wp} from '../../helpers/Dimensions';
import {APIURL} from '../../helpers/Constants';
import {getAccessToken, withAuth} from '../../helpers/Auth';
import {useTranslation} from 'react-i18next';
import i18n from '../../i18n';

// "Real time" is short polling, same as the web chat (assets/js/chat.js)
const POLL_MSG_MS = 3000;
const POLL_LIST_MS = 8000;
const MAX_MESSAGE_LEN = 2000;
const AVATAR_COLORS = ['#ef5b6b', '#f5b82e', '#3cc9a4', '#5b8def', '#a66cf0', '#e3734b', '#2bb3c0', '#d4508c'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const isOk = json => json && (json.status === 1 || json.status === true || json.success === true);

const api = async (method, action, params = {}) => {
  const token = await getAccessToken();
  let url = `${APIURL}/api/v1/vendor/chat/${action}`;
  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  };
  if (method === 'GET') {
    const query = {...params, _: Date.now()};
    url += '?' + Object.keys(query).map(k => `${encodeURIComponent(k)}=${encodeURIComponent(query[k])}`).join('&');
  } else {
    opts.body = JSON.stringify(params);
  }
  const res = await fetch(url, opts);
  return res.json().catch(() => null);
};

// Server sends "YYYY-MM-DD HH:MM:SS" in server local time
const parseDate = s => {
  const p = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  return p ? new Date(+p[1], +p[2] - 1, +p[3], +p[4], +p[5], +(p[6] || 0)) : null;
};
const pad = n => (n < 10 ? '0' + n : '' + n);
const fmtTime = d => (d ? pad(d.getHours()) + ':' + pad(d.getMinutes()) : '');
const dayKey = d => (d ? d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() : '');
// Month name in the app language; falls back to English if Intl lacks the locale
const fmtShortDate = (d, withYear = false) => {
  try {
    const opts = withYear ? {day: 'numeric', month: 'short', year: 'numeric'} : {day: 'numeric', month: 'short'};
    return new Intl.DateTimeFormat(i18n.language || 'en', opts).format(d);
  } catch (e) {
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + (withYear ? ' ' + d.getFullYear() : '');
  }
};

const avatarColor = name => {
  const n = (name || '?').trim();
  let h = 0;
  for (let i = 0; i < n.length; i++) {
    h = (h * 31 + n.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
};

const Avatar = ({name}) => (
  <View style={[styles.avatar, {backgroundColor: avatarColor(name)}]}>
    <Text style={styles.avatarText}>{(name || '?').trim().charAt(0).toUpperCase()}</Text>
  </View>
);

const ChatComponent = ({navigation}) => {
  const {t} = useTranslation();
  const [convs, setConvs] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState(0);
  const [messages, setMessages] = useState([]);
  const [msgsLoading, setMsgsLoading] = useState(false);
  const [readUpto, setReadUpto] = useState(0);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const activeIdRef = useRef(0);
  const lastIdRef = useRef(0);
  const seenRef = useRef(new Set());
  const genRef = useRef(0);
  const loadingMsgsRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);

  const loadConversations = useCallback(async () => {
    try {
      const json = await api('GET', 'conversations', {include: activeIdRef.current});
      if (!isOk(json)) {
        return;
      }
      // The open thread is being read right now; don't flash an unread badge for it
      const list = (json.data.conversations || []).map(c =>
        c.conversation_id === activeIdRef.current ? {...c, unread: 0} : c,
      );
      setConvs(list);
    } catch (e) {
    } finally {
      setListLoading(false);
    }
  }, []);

  const fetchMessages = useCallback(async initial => {
    const id = activeIdRef.current;
    if (!id || (loadingMsgsRef.current && !initial)) {
      return;
    }
    loadingMsgsRef.current = true;
    const gen = genRef.current;
    try {
      const json = await api('GET', 'messages', {conversation_id: id, after_id: lastIdRef.current});
      // Ignore responses that belong to a thread that has since been (re)opened
      if (gen !== genRef.current || !isOk(json)) {
        return;
      }
      const fresh = (json.data.messages || []).filter(m => !seenRef.current.has(m.message_id));
      fresh.forEach(m => {
        seenRef.current.add(m.message_id);
        lastIdRef.current = Math.max(lastIdRef.current, m.message_id);
      });
      if (fresh.length) {
        setMessages(prev => [...prev, ...fresh]);
      }
      setReadUpto(json.data.read_upto || 0);
    } catch (e) {
    } finally {
      if (gen === genRef.current) {
        loadingMsgsRef.current = false;
        if (initial) {
          setMsgsLoading(false);
        }
      }
    }
  }, []);

  const openConversation = id => {
    activeIdRef.current = id;
    genRef.current += 1;
    loadingMsgsRef.current = false;
    lastIdRef.current = 0;
    seenRef.current = new Set();
    setActiveId(id);
    setMessages([]);
    setReadUpto(0);
    setText('');
    setError('');
    setMsgsLoading(true);
    setConvs(prev => prev.map(c => (c.conversation_id === id ? {...c, unread: 0} : c)));
    fetchMessages(true).then(loadConversations);
  };

  const closeConversation = useCallback(() => {
    activeIdRef.current = 0;
    genRef.current += 1;
    setActiveId(0);
    loadConversations();
  }, [loadConversations]);

  const onBack = () => {
    if (activeIdRef.current) {
      closeConversation();
      return;
    }
    if (navigation?.goBack) {
      navigation.goBack();
    }
  };

  const send = async () => {
    if (sending || !activeIdRef.current) {
      return;
    }
    const msg = text.trim();
    if (!msg) {
      setError(t('Please type a message.'));
      return;
    }
    setError('');
    setSending(true);
    const gen = genRef.current;
    try {
      const json = await api('POST', 'send', {conversation_id: activeIdRef.current, message: msg});
      if (gen !== genRef.current) {
        return;
      }
      if (!isOk(json)) {
        setError((json && json.message) || t('Unable to send message.'));
        return;
      }
      setText('');
      const m = json.data.message;
      if (m && !seenRef.current.has(m.message_id)) {
        seenRef.current.add(m.message_id);
        lastIdRef.current = Math.max(lastIdRef.current, m.message_id);
        setMessages(prev => [...prev, m]);
      }
      loadConversations();
    } catch (e) {
      setError(t('Network error - message not sent.'));
    } finally {
      setSending(false);
    }
  };

  // Initial load + polling (paused while the app is in the background)
  useEffect(() => {
    let alive = true;
    let msgTimer = null;
    let listTimer = null;

    const pollMessages = () => {
      msgTimer = setTimeout(async () => {
        if (appStateRef.current === 'active') {
          await fetchMessages(false);
        }
        if (alive) {
          pollMessages();
        }
      }, POLL_MSG_MS);
    };
    const pollList = () => {
      listTimer = setTimeout(async () => {
        if (appStateRef.current === 'active') {
          await loadConversations();
        }
        if (alive) {
          pollList();
        }
      }, POLL_LIST_MS);
    };

    const sub = AppState.addEventListener('change', next => {
      const wasActive = appStateRef.current === 'active';
      appStateRef.current = next;
      if (next === 'active' && !wasActive) {
        fetchMessages(false);
        loadConversations();
      }
    });

    loadConversations();
    pollMessages();
    pollList();

    return () => {
      alive = false;
      clearTimeout(msgTimer);
      clearTimeout(listTimer);
      sub.remove();
    };
  }, [fetchMessages, loadConversations]);

  // Android back button closes the open conversation first
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (activeIdRef.current) {
        closeConversation();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [closeConversation]);

  const activeConv = convs.find(c => c.conversation_id === activeId) || null;

  const filteredConvs = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) {
      return convs;
    }
    return convs.filter(c =>
      `${c.peer_name} ${c.peer_sub} ${c.last_message}`.toLowerCase().includes(q),
    );
  }, [convs, search]);

  // Messages with day separators, newest first for the inverted list
  const messageItems = useMemo(() => {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const items = [];
    let lastDay = '';
    messages.forEach(m => {
      const d = parseDate(m.date_added);
      const dk = dayKey(d);
      if (dk && dk !== lastDay) {
        lastDay = dk;
        let label = fmtShortDate(d, true);
        if (dk === dayKey(today)) {
          label = t('Today');
        } else if (dk === dayKey(yesterday)) {
          label = t('Yesterday');
        }
        items.push({type: 'day', key: 'd-' + dk, label});
      }
      items.push({type: 'msg', key: 'm-' + m.message_id, m, time: fmtTime(d)});
    });
    return items.reverse();
  }, [messages, t]);

  const fmtListTime = s => {
    const d = parseDate(s);
    if (!d) {
      return '';
    }
    return dayKey(d) === dayKey(new Date()) ? fmtTime(d) : fmtShortDate(d);
  };

  const renderConversation = ({item: c}) => {
    const preview = c.last_message
      ? (c.last_sender === 'vendor' ? t('You: ') : '') + c.last_message
      : t('No messages yet');
    const unread = c.unread > 0;
    return (
      <Pressable
        onPress={() => openConversation(c.conversation_id)}
        style={({pressed}) => [styles.convRow, unread && styles.convRowUnread, pressed && styles.pressed]}>
        <Avatar name={c.peer_name} />
        <View style={styles.convBody}>
          <View style={styles.convTop}>
            <Text style={styles.convName} numberOfLines={1}>{c.peer_name}</Text>
            <Text style={styles.convTime}>{fmtListTime(c.last_message_at)}</Text>
          </View>
          <View style={styles.convBottom}>
            <Text style={[styles.convPreview, unread && styles.convPreviewUnread]} numberOfLines={1}>
              {preview}
            </Text>
            {unread ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{c.unread > 99 ? '99+' : String(c.unread)}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
    );
  };

  const renderProduct = p => (
    <Pressable
      disabled={!p.url}
      onPress={() => Linking.openURL(p.url).catch(() => {})}
      style={styles.product}>
      {p.image ? <Image source={{uri: p.image}} style={styles.productImage} /> : null}
      <View style={styles.productInfo}>
        <Text style={styles.productLabel}>{t('Product inquiry').toUpperCase()}</Text>
        <Text style={styles.productName} numberOfLines={2}>{p.name}</Text>
        <Text style={styles.productPrice}>
          {p.price_label}
          {p.min_qty ? <Text style={styles.productMoq}>{`  ${t('Min. order')}: ${p.min_qty}`}</Text> : null}
        </Text>
      </View>
    </Pressable>
  );

  const renderMessage = ({item}) => {
    if (item.type === 'day') {
      return (
        <View style={styles.dayWrap}>
          <Text style={styles.dayText}>{item.label}</Text>
        </View>
      );
    }
    const m = item.m;
    const mine = m.sender_type === 'vendor';
    const read = mine && m.message_id <= readUpto;
    return (
      <View style={[styles.msgRow, mine && styles.msgRowMine]}>
        <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
          {m.product ? renderProduct(m.product) : null}
          <Text style={[styles.msgText, mine && styles.msgTextMine]}>{m.message}</Text>
          <View style={styles.metaRow}>
            <Text style={[styles.metaText, mine && styles.metaTextMine]}>{item.time}</Text>
            {mine ? (
              <Text style={[styles.tick, read && styles.tickRead]}>{read ? '✓✓' : '✓'}</Text>
            ) : null}
          </View>
        </View>
      </View>
    );
  };

  const notice = (
    <Text style={styles.notice}>{t('Keep chats and transactions on CHERU for your protection.')}</Text>
  );

  const renderList = () => (
    <View style={styles.flex}>
      <View style={styles.searchWrap}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={t('Search conversations')}
          placeholderTextColor="#9A9AA8"
          style={styles.searchInput}
        />
      </View>
      {listLoading ? (
        <ActivityIndicator style={styles.loader} color="#3F2E93" />
      ) : (
        <FlatList
          data={filteredConvs}
          keyExtractor={c => String(c.conversation_id)}
          renderItem={renderConversation}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {search.trim() ? t('No conversations match your search.') : t('No conversations yet.')}
            </Text>
          }
        />
      )}
    </View>
  );

  const renderThread = () => (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.peerBar}>
        <Text style={styles.peerName} numberOfLines={1}>{activeConv?.peer_name || ''}</Text>
        {activeConv?.peer_sub ? (
          <Text style={styles.peerSub} numberOfLines={1}>{activeConv.peer_sub}</Text>
        ) : null}
      </View>

      <View style={styles.messagesArea}>
        {messages.length ? (
          <FlatList
            inverted
            data={messageItems}
            keyExtractor={item => item.key}
            renderItem={renderMessage}
            contentContainerStyle={styles.messagesContent}
            ListFooterComponent={notice}
            keyboardShouldPersistTaps="handled"
          />
        ) : (
          <View style={styles.messagesContent}>
            {notice}
            {msgsLoading ? (
              <ActivityIndicator style={styles.loader} color="#3F2E93" />
            ) : (
              <Text style={styles.notice}>{t('No messages in this conversation yet.')}</Text>
            )}
          </View>
        )}
      </View>

      <View style={styles.composer}>
        <TextInput
          value={text}
          onChangeText={v => {
            setText(v);
            if (error) {
              setError('');
            }
          }}
          placeholder={t('Please type your message here...')}
          placeholderTextColor="#9A9AA8"
          multiline
          maxLength={MAX_MESSAGE_LEN}
          style={styles.composerInput}
        />
        <Pressable
          onPress={send}
          disabled={sending}
          style={({pressed}) => [styles.sendBtn, (pressed || sending) && styles.pressed]}>
          {sending ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Text style={styles.sendText}>{t('Send')}</Text>
          )}
        </Pressable>
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </KeyboardAvoidingView>
  );

  return (
    <ScreenWrapper
      topColor="#3F2E93"
      bottomColor="#FFFFFF"
      barStyle="light-content"
      backgroundColor="#FFFFFF">
      <Header title={t('Messages')} onBack={onBack} />
      {activeId ? renderThread() : renderList()}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  pressed: {
    opacity: 0.75,
  },
  loader: {
    marginTop: hp(4),
  },
  emptyText: {
    textAlign: 'center',
    marginTop: hp(5),
    fontSize: fp(1.5),
    color: '#6C6C7A',
    fontWeight: '600',
  },
  searchWrap: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFF5',
  },
  searchInput: {
    height: hp(5.5),
    borderWidth: 1,
    borderColor: '#E3E3EC',
    borderRadius: hp(2.75),
    paddingHorizontal: wp(4),
    fontSize: fp(1.6),
    color: '#111118',
  },
  convRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.6),
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFF5',
  },
  convRowUnread: {
    backgroundColor: '#F3F4F8',
  },
  avatar: {
    width: wp(12),
    height: wp(12),
    borderRadius: wp(6),
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: fp(2.1),
    fontWeight: '700',
  },
  convBody: {
    flex: 1,
    marginLeft: wp(3),
  },
  convTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  convName: {
    flex: 1,
    fontSize: fp(1.75),
    fontWeight: '700',
    color: '#111118',
    marginRight: wp(2),
  },
  convTime: {
    fontSize: fp(1.25),
    color: '#6C6C7A',
  },
  convBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: hp(0.5),
  },
  convPreview: {
    flex: 1,
    fontSize: fp(1.45),
    color: '#6C6C7A',
  },
  convPreviewUnread: {
    color: '#111118',
    fontWeight: '700',
  },
  badge: {
    minWidth: wp(5.5),
    height: wp(5.5),
    borderRadius: wp(2.75),
    paddingHorizontal: wp(1.5),
    backgroundColor: '#2D5BE3',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: wp(2),
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: fp(1.15),
    fontWeight: '700',
  },
  peerBar: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.2),
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFF5',
    backgroundColor: '#FFFFFF',
  },
  peerName: {
    fontSize: fp(1.9),
    fontWeight: '700',
    color: '#111118',
  },
  peerSub: {
    marginTop: hp(0.3),
    fontSize: fp(1.35),
    color: '#6C6C7A',
  },
  messagesArea: {
    flex: 1,
    backgroundColor: '#F3F4F8',
  },
  messagesContent: {
    paddingHorizontal: wp(3),
    paddingVertical: hp(1.5),
  },
  notice: {
    textAlign: 'center',
    fontSize: fp(1.3),
    color: '#6C6C7A',
    marginVertical: hp(1),
  },
  dayWrap: {
    alignItems: 'center',
    marginVertical: hp(1),
  },
  dayText: {
    fontSize: fp(1.25),
    color: '#6C6C7A',
    backgroundColor: '#E6E7EE',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.4),
    borderRadius: wp(3),
    overflow: 'hidden',
  },
  msgRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginVertical: hp(0.5),
  },
  msgRowMine: {
    justifyContent: 'flex-end',
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: wp(3),
    paddingHorizontal: wp(3),
    paddingVertical: hp(1),
  },
  bubbleTheirs: {
    backgroundColor: '#FFFFFF',
  },
  bubbleMine: {
    backgroundColor: '#3F2E93',
  },
  msgText: {
    fontSize: fp(1.6),
    color: '#111118',
  },
  msgTextMine: {
    color: '#FFFFFF',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: hp(0.4),
  },
  metaText: {
    fontSize: fp(1.15),
    color: '#6C6C7A',
  },
  metaTextMine: {
    color: '#D6D1F5',
  },
  tick: {
    marginLeft: wp(1),
    fontSize: fp(1.2),
    color: '#D6D1F5',
  },
  tickRead: {
    color: '#7FE0FF',
  },
  product: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#E3E3EC',
    borderRadius: wp(2),
    padding: wp(2),
    marginBottom: hp(1),
    backgroundColor: '#FFFFFF',
  },
  productImage: {
    width: wp(14),
    height: wp(14),
    borderRadius: wp(1),
    resizeMode: 'cover',
  },
  productInfo: {
    flex: 1,
    marginLeft: wp(3),
  },
  productLabel: {
    fontSize: fp(1.1),
    color: '#6C6C7A',
    letterSpacing: 0.5,
  },
  productName: {
    fontSize: fp(1.5),
    fontWeight: '700',
    color: '#111118',
    marginTop: hp(0.3),
  },
  productPrice: {
    fontSize: fp(1.45),
    fontWeight: '700',
    color: '#111118',
    marginTop: hp(0.3),
  },
  productMoq: {
    fontSize: fp(1.3),
    fontWeight: '400',
    color: '#6C6C7A',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: wp(3),
    paddingVertical: hp(1),
    borderTopWidth: 1,
    borderTopColor: '#EFEFF5',
    backgroundColor: '#FFFFFF',
  },
  composerInput: {
    flex: 1,
    minHeight: hp(5.5),
    maxHeight: hp(16),
    borderWidth: 1,
    borderColor: '#E3E3EC',
    borderRadius: wp(3),
    paddingHorizontal: wp(3),
    paddingTop: hp(1.2),
    paddingBottom: hp(1.2),
    fontSize: fp(1.6),
    color: '#111118',
    textAlignVertical: 'top',
  },
  sendBtn: {
    height: hp(5.5),
    minWidth: wp(18),
    marginLeft: wp(2),
    borderRadius: hp(2.75),
    backgroundColor: '#2D5BE3',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: wp(4),
  },
  sendText: {
    color: '#FFFFFF',
    fontSize: fp(1.6),
    fontWeight: '700',
  },
  errorText: {
    color: '#E53935',
    fontSize: fp(1.3),
    paddingHorizontal: wp(4),
    paddingBottom: hp(1),
    backgroundColor: '#FFFFFF',
  },
});

const Chat = withAuth(ChatComponent);

export default Chat;
