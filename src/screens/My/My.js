import React, {useEffect, useState} from 'react';
import {Alert, Image, Modal, Platform, Pressable, StyleSheet, Text, ToastAndroid, View} from 'react-native';
import Footer from '../../components/Footer';
import Header from '../../components/Header';
import ScreenWrapper from '../../components/ScreenWrapper';
import {fp, hp, wp} from '../../helpers/Dimensions';
import {APIURL} from '../../helpers/Constants';
import {getAccessToken, setAccessToken, withAuth} from '../../helpers/Auth';
import {FORWARDARROWBLUE, USERBLACKICON} from '../../assets/Icon';
import {useTranslation} from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import '../../i18n';
import {applyLanguage, fetchLanguages} from '../../helpers/Languages';
import LanguageModal from '../../components/LanguageModal';

const MyComponent = ({navigation}) => {
  const {t, i18n} = useTranslation();
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [customer, setCustomer] = useState(null);
  const [langModalVisible, setLangModalVisible] = useState(false);
  const [currentLang, setCurrentLang] = useState('en');
  const [languages, setLanguages] = useState([]);
  const [langLoading, setLangLoading] = useState(false);
  const [currencyModalVisible, setCurrencyModalVisible] = useState(false);
  const [currentCurrency, setCurrentCurrency] = useState('USD');
  const [hasMembership, setHasMembership] = useState(false);

  const showToast = msg => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    } else {
      Alert.alert(msg);
    }
  };

  const onBack = () => {
    if (navigation?.goBack) {
      navigation.goBack();
    }
  };

  const onLogout = async () => {
    const token = await getAccessToken();
    
    if (!token) {
      navigation?.reset({
        index: 0,
        routes: [{name: 'Login'}],
      });
      return;
    }

    if (logoutLoading) {
      return;
    }

    try {
      setLogoutLoading(true);
      const res = await fetch(`${APIURL}/api/v1/vendor/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const json = await res.json().catch(() => null);
      const ok = res.ok && json && (json.status === 1 || json.status === true || json.success === true);

      if (!ok) {
        const msg = (json && (json.message || json.error)) || t('Logout failed');
        showToast(msg);
        return;
      }

      setAccessToken('');
      showToast(t('Logout Successfully'));
      navigation?.reset({
        index: 0,
        routes: [{name: 'Login'}],
      });
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setLogoutLoading(false);
    }
  };

    const loadProfile = async () => {
    const token = await getAccessToken();
    if (!token) {
      return;
    }

    try {
      setProfileLoading(true);
      const res = await fetch(`${APIURL}/api/v1/vendor/profile`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const json = await res.json().catch(() => null);
      const ok = res.ok && json && (json.status === 1 || json.status === true || json.success === true);

      if (!ok) {
        const msg = (json && (json.message || json.error)) || t('Failed to load profile');
        showToast(msg);
        return;
      }

      setCustomer(json.data);
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setProfileLoading(false);
    }
  };

  // Messages (chat) is only available to vendors with an active membership plan
  const loadMembership = async () => {
    const token = await getAccessToken();
    if (!token) {
      return;
    }

    try {
      const res = await fetch(`${APIURL}/api/v1/vendor/membership/status`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const json = await res.json().catch(() => null);
      const ok = res.ok && json && (json.status === 1 || json.status === true || json.success === true);
      setHasMembership(Boolean(ok && json.data && json.data.has_active_membership));
    } catch (e) {
      setHasMembership(false);
    }
  };

  // Active languages from ec_language
  const loadLanguages = async () => {
    try {
      setLangLoading(true);
      const list = await fetchLanguages();
      if (list) {
        setLanguages(list);
      }
    } catch (e) {
    } finally {
      setLangLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
    loadMembership();
    loadLanguages();
    setCurrentLang(i18n.language || 'en');
    // Load saved currency
    AsyncStorage.getItem('app_currency').then(saved => {
      if (saved) setCurrentCurrency(saved);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSelectLanguage = async lang => {
    try {
      await applyLanguage(lang.iso_code);
      setCurrentLang(lang.iso_code);
      setLangModalVisible(false);
      showToast(t('Language Changed Successfully'));
    } catch (e) {
      showToast(t('Failed to change language'));
      return;
    }

    // Save the vendor's preferred language on the server (also used by the web panel)
    try {
      const token = await getAccessToken();
      await fetch(`${APIURL}/api/v1/vendor/set-language`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({language_id: lang.language_id}),
      });
    } catch (e) {}

    // Remount the screens so data from the API (product names, statuses...) is
    // fetched again in the new language
    navigation?.reset({
      index: 1,
      routes: [{name: 'Dashboard'}, {name: 'My'}],
    });
  };

  const onSelectCurrency = async (currencyCode) => {
    try {
      await AsyncStorage.setItem('app_currency', currencyCode);
      setCurrentCurrency(currencyCode);
      setCurrencyModalVisible(false);
      showToast(t('Currency Changed Successfully'));
    } catch (e) {
      showToast(t('Failed to change currency'));
    }
  };

  const onFooterPress = key => {
    if (key === 'Earning') {
      navigation.navigate('Earning');
    } else if (key === 'Product') {
      navigation.navigate('Product');
    } else if (key === 'Order') {
      navigation.navigate('Order');
    } else if (key === 'Dashboard') {
      navigation.navigate('Dashboard');
    }
  };

  const items = [
    {key: 'Account', label: t('Account')},
    {key: 'ChangePassword', label: t('Change Password')},
    {key: 'Reviews', label: t('Reviews')},
    {key: 'Returns', label: t('Returns')},
    ...(hasMembership ? [{key: 'Messages', label: t('Messages')}] : []),
    {key: 'Language', label: t('Change Language')},
    {key: 'Currency', label: t('Change Currency')},
    {key: 'Logout', label: t('Logout'), danger: true},
  ];

  return (
    <ScreenWrapper
      topColor="#3F2E93"
      bottomColor="#FFFFFF"
      barStyle="light-content"
      backgroundColor="#FFFFFF">
      <Header title={t('My')} onBack={onBack} />

      <View style={styles.content}>
        <View style={styles.profileRow}>
          <View style={styles.avatar}>
            <Image source={USERBLACKICON} style={styles.avatarIcon} />
          </View>

          <View style={styles.profileText}>
            <Text style={styles.name} numberOfLines={1}>
              {profileLoading ? t('Loading...') : customer?.name || '-'}
            </Text>
            <Text style={styles.profileMeta} numberOfLines={1}>
              {profileLoading ? t('Loading...') : customer?.email || '-'}
            </Text>
            <Text style={styles.profileMeta} numberOfLines={1}>
              {profileLoading ? t('Loading...') : customer?.mobile || '-'}
            </Text>
          </View>
        </View>

        <View style={styles.list}>
          {items.map((item, idx) => {
            const last = idx === items.length - 1;
            return (
              <Pressable
                key={item.key}
                onPress={() => {
                  if (item.key === 'Account') {
                    navigation?.navigate?.('Account');
                    return;
                  }
                  if (item.key === 'ChangePassword') {
                    navigation?.navigate?.('ChangePassword');
                    return;
                  }
                  if (item.key === 'Reviews') {
                    navigation?.navigate?.('Reviews');
                    return;
                  }
                  if (item.key === 'Returns') {
                    navigation?.navigate?.('Returns');
                    return;
                  }
                  if (item.key === 'Messages') {
                    navigation?.navigate?.('Chat');
                    return;
                  }
                  if (item.key === 'Language') {
                    setLangModalVisible(true);
                    loadLanguages();
                    return;
                  }
                  if (item.key === 'Currency') {
                    setCurrencyModalVisible(true);
                    return;
                  }
                  if (item.key === 'Logout') {
                    onLogout();
                    return;
                  }
                  Alert.alert(item.label);
                }}
                style={({pressed}) => [
                  styles.row,
                  pressed && styles.pressed,
                  !last && styles.rowBorder,
                ]}>
                <Text style={[styles.rowText, item.danger && styles.rowTextDanger]}>
                  {item.label}
                </Text>
                <Image
                  source={FORWARDARROWBLUE}
                  style={[styles.chevron, item.danger && styles.chevronDanger]}
                />
              </Pressable>
            );
          })}
        </View>
      </View>

      <LanguageModal
        visible={langModalVisible}
        onClose={() => setLangModalVisible(false)}
        languages={languages}
        loading={langLoading}
        current={currentLang}
        onSelect={onSelectLanguage}
      />

      <Modal
        visible={currencyModalVisible}
        transparent={false}
        animationType="slide"
        onRequestClose={() => setCurrencyModalVisible(false)}>
        <ScreenWrapper
          topColor="#3F2E93"
          bottomColor="#FFFFFF"
          barStyle="light-content"
          backgroundColor="#FFFFFF">
          <Header title={t('Change Currency')} onBack={() => setCurrencyModalVisible(false)} />

          <View style={styles.langContainer}>
            <Text style={styles.langDesc}>{t('Select Currency Desc')}</Text>

            {[
              {code: 'USD', label: 'US Dollar'},
              {code: 'AUD', label: 'Australia Dollar'},
              {code: 'INR', label: 'Indian Rupee'},
            ].map(currency => {
              const active = currentCurrency === currency.code;
              return (
                <Pressable
                  key={currency.code}
                  onPress={() => onSelectCurrency(currency.code)}
                  style={({pressed}) => [
                    styles.langRow,
                    active && styles.langRowActive,
                    pressed && styles.pressed,
                  ]}>
                  <View style={styles.langLeft}>
                    <Text style={[styles.langText, active && styles.langTextActive]}>
                      {currency.code} - {t(currency.label)}
                    </Text>
                  </View>
                  {active ? (
                    <Text style={styles.checkIcon}>✓</Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </ScreenWrapper>
      </Modal>

      <Footer active="Account" onPress={onFooterPress} />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: wp(6),
    paddingTop: hp(3),
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(3),
  },
  avatar: {
    width: wp(14),
    height: wp(14),
    borderRadius: wp(7),
    backgroundColor: '#F5C34B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarIcon: {
    width: fp(2.6),
    height: fp(2.6),
    resizeMode: 'contain',
    tintColor: '#111118',
  },
  profileText: {
    marginLeft: wp(4),
    flex: 1,
  },
  name: {
    fontSize: fp(2),
    color: '#111118',
    fontWeight: '800',
  },
  profileMeta: {
    marginTop: hp(0.4),
    fontSize: fp(1.3),
    fontWeight: '700',
    color: '#6C6C7A',
  },
  list: {
    borderRadius: wp(3),
    backgroundColor: '#FFFFFF',
  },
  row: {
    height: hp(6.2),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: wp(2),
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFF5',
  },
  rowText: {
    fontSize: fp(1.7),
    color: '#111118',
    fontWeight: '600',
  },
  rowTextDanger: {
    color: '#E53935',
  },
  chevron: {
    width: fp(1.8),
    height: fp(1.8),
    resizeMode: 'contain',
    tintColor: '#6C6C7A',
  },
  chevronDanger: {
    tintColor: '#E53935',
  },
  pressed: {
    opacity: 0.75,
  },
  langContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: wp(6),
    paddingTop: hp(2.5),
  },
  langDesc: {
    fontSize: fp(1.45),
    color: '#6C6C7A',
    fontWeight: '600',
    marginBottom: hp(2.5),
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: hp(1.2),
    paddingHorizontal: wp(4),
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFF5',
    borderRadius: wp(2.5),
    marginBottom: hp(1.2),
    backgroundColor: '#FFFFFF',
  },
  langRowActive: {
    backgroundColor: '#F3F4F8',
    borderColor: '#3F2E93',
    borderWidth: 1,
  },
  langLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: wp(4),
  },
  langText: {
    fontSize: fp(1.7),
    color: '#111118',
    fontWeight: '600',
  },
  langTextActive: {
    color: '#3F2E93',
    fontWeight: '800',
  },
  checkIcon: {
    fontSize: fp(1.9),
    fontWeight: '900',
    color: '#3F2E93',
  },
});

const My = withAuth(MyComponent);

export default My;
