import React, {useState} from 'react';
import {Alert, Image, Platform, Pressable, StyleSheet, Text, ToastAndroid, View} from 'react-native';
import ScreenWrapper from '../../components/ScreenWrapper';
import {LOGO} from '../../assets/Icon';
import {fp, hp, wp} from '../../helpers/Dimensions';
import {APIURL} from '../../helpers/Constants';
import Button from '../../components/Button';
import Textbox from '../../components/Textbox';
import LanguageSelector from '../../components/LanguageSelector';
import {useTranslation} from 'react-i18next';
import '../../i18n';

const Forgotpassword = ({navigation}) => {
  const {t} = useTranslation();
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);

  const showToast = msg => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    } else {
      Alert.alert(msg);
    }
  };

  const onSubmit = async () => {
    const email = value.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email) {
      showToast(t('Please enter email address'));
      return;
    }

    if (!emailRegex.test(email)) {
      showToast(t('Please enter valid email address'));
      return;
    }

    if (loading) {
      return;
    }

    try {
      setLoading(true);
      const body = new URLSearchParams();
      body.append('email', email);

      const res = await fetch(`${APIURL}/api/v1/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        },
        body: body.toString(),
      });

      const json = await res.json().catch(() => null);
      const ok = res.ok && json && (json.status === 1 || json.status === true || json.success === true);

      if (!ok) {
        const msg = (json && (json.message || json.error)) || t('Request failed');
        showToast(msg);
        return;
      }

      showToast((json && json.message) || t('Success'));
      setTimeout(() => {
        navigation?.navigate?.('Login');
      }, 700);
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenWrapper topColor="#FFFFFF" bottomColor="#FFFFFF" barStyle="dark-content" backgroundColor="#FFFFFF">
      <View style={styles.container}>
        <LanguageSelector style={styles.languageSelector} />
        <Image source={LOGO} style={styles.logo} />
        <Text style={styles.brand}>{t('Reseller')}</Text>

        <Text style={styles.title}>{t('Forgot Password')}</Text>

        <View style={styles.form}>
          <Textbox
            placeholder={t('Email address')}
            value={value}
            onChangeText={setValue}
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.textboxWrap}
            inputStyle={styles.textbox}
          />

          <Button
            title={loading ? t('Submitting...') : t('Submit')}
            onPress={onSubmit}
            style={styles.submitBtn}
            disabled={loading}
          />
        </View>

        <View style={styles.backRow}>
          <Text style={styles.backText}>{t('Back to ')}</Text>
          <Pressable onPress={() => navigation?.navigate?.('Login')}>
            <Text style={styles.backLink}>{t('Sign In')}</Text>
          </Pressable>
        </View>
      </View>
    </ScreenWrapper>
  );
};

export default Forgotpassword;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: wp(10),
    paddingTop: hp(5),
  },
  languageSelector: {
    position: 'absolute',
    top: hp(1.5),
    right: wp(5),
    zIndex: 1,
  },
  logo: {
    width: wp(60),
    height: hp(12),
    resizeMode: 'contain',
    alignSelf: 'center',
  },
  brand: {
    textAlign: 'center',
    fontSize: fp(2),
    fontWeight: '800',
    color: '#3F2E93',
    letterSpacing: 1,
    marginTop: hp(0.5),
    marginBottom: hp(6),
  },
  title: {
    textAlign: 'center',
    fontSize: fp(2.1),
    fontWeight: '800',
    color: '#111118',
    marginBottom: hp(2.5),
  },
  form: {
    marginTop: hp(0.5),
  },
  textboxWrap: {
    marginTop: 0,
  },
  textbox: {
    backgroundColor: '#EEF3FF',
    borderWidth: 0,
    borderColor: 'transparent',
    borderRadius: wp(2.5),
    paddingHorizontal: wp(4),
  },
  submitBtn: {
    marginTop: hp(2.2),
    height: hp(5.5),
  },
  backRow: {
    marginTop: hp(3),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backText: {
    fontSize: fp(1.5),
    fontWeight: '500',
    color: '#111118',
  },
  backLink: {
    fontSize: fp(1.5),
    fontWeight: '700',
    color: '#7F63FF',
  },
});
