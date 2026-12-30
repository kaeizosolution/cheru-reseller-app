import React, {useState} from 'react';
import {Alert, Image, Platform, Pressable, StyleSheet, Text, ToastAndroid, View} from 'react-native';
import ScreenWrapper from '../../components/ScreenWrapper';
import {LOGO} from '../../assets/Icon';
import {fp, hp, wp} from '../../helpers/Dimensions';
import {APIURL} from '../../helpers/Constants';
import {setAccessToken} from '../../helpers/Auth';
import Button from '../../components/Button';
import Textbox from '../../components/Textbox';
import LanguageSelector from '../../components/LanguageSelector';
import {useTranslation} from 'react-i18next';
import '../../i18n';

const Login = ({navigation}) => {
  const {t} = useTranslation();
  const [username, setUsername] = useState('rohan@gmail.com');
  const [password, setPassword] = useState('123456');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const showToast = msg => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    } else {
      Alert.alert(msg);
    }
  };

  const onSignIn = async () => {
    const u = username.trim();
    const p = password.trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const mobileRegex = /^\d{10,15}$/;

    const validLogin = emailRegex.test(u) || mobileRegex.test(u);
    if (!u || !p) {
      showToast(t('Please enter email/mobile and password'));
      return;
    }
    if (!validLogin) {
      showToast(t('Please enter valid email id or mobile no'));
      return;
    }

    if (loading) {
      return;
    }

    try {
      setLoading(true);
      const body = new URLSearchParams();
      body.append('email', u);
      body.append('password', p);

      const res = await fetch(`${APIURL}/api/v1/vendor/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        },
        body: body.toString(),
      });

      const json = await res.json().catch(() => null);
      const ok = res.ok && json && (json.status === 1 || json.status === true || json.success === true);

      if (!ok) {
        const msg = (json && (json.message || json.error)) || t('Login failed');
        showToast(msg);
        return;
      }

      const token =
        json?.data?.access_token ??
        json?.data?.token ??
        json?.data?.data?.access_token ??
        json?.data?.data?.token ??
        json?.access_token ??
        json?.token;
      if (token) {
        setAccessToken(token);
      }

      navigation?.navigate?.('Dashboard');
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

        <Text style={styles.heading}>{t('Welcome Back!')}</Text>
        <Text style={styles.subheading}>{t("Let's continue your shopping journey")}</Text>

        <View style={styles.form}>
          <Textbox
            placeholder={t('Username or email address')}
            value={username}
            onChangeText={setUsername}
            style={styles.textboxWrap}
            inputStyle={styles.textbox}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <Textbox
            placeholder={t('Password')}
            value={password}
            onChangeText={setPassword}
            style={styles.textboxWrap}
            inputStyle={styles.textbox}
            secureTextEntry={!showPassword}
            right={
              <Pressable
                onPress={() => setShowPassword(v => !v)}
                hitSlop={10}
                style={({pressed}) => [styles.eyeBtn, pressed && styles.eyePressed]}>
                <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁'}</Text>
              </Pressable>
            }
          />

          <Pressable
            style={styles.forgotWrap}
            onPress={() => navigation?.navigate?.('Forgotpassword')}>
            <Text style={styles.forgot}>{t('Forgot Password?')}</Text>
          </Pressable>

          <Button
            title={loading ? t('Signing In...') : t('Sign In')}
            onPress={onSignIn}
            style={styles.signInBtn}
            disabled={loading}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>{t("Don't have an account? ")}</Text>
          <Pressable onPress={() => navigation?.navigate?.('Register')}>
            <Text style={styles.footerLink}>{t('Sign up')}</Text>
          </Pressable>
        </View>
      </View>
    </ScreenWrapper>
  );
};

export default Login;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: wp(8),
    paddingTop: hp(4),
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
    marginBottom: hp(4),
  },
  heading: {
    fontSize: fp(2.4),
    fontWeight: '800',
    color: '#111118',
    textAlign: 'center',
  },
  subheading: {
    fontSize: fp(1.6),
    fontWeight: '500',
    color: '#6C6C7A',
    textAlign: 'center',
    marginTop: hp(0.8),
  },
  form: {
    marginTop: hp(4.4),
  },
  textboxWrap: {
    marginTop: hp(1.6),
  },
  textbox: {
    height: hp(5.2),
    backgroundColor: '#EEF2FF',
    borderWidth: 0,
    borderColor: 'transparent',
    borderRadius: wp(2.5),
  },
  eyeBtn: {
    padding: wp(1),
  },
  eyePressed: {
    opacity: 0.6,
  },
  eyeIcon: {
    fontSize: fp(2),
    color: '#6C6C7A',
  },
  forgotWrap: {
    alignSelf: 'flex-end',
    marginTop: hp(1.5),
  },
  forgot: {
    fontSize: fp(1.5),
    fontWeight: '600',
    color: '#7F63FF',
  },
  signInBtn: {
    marginTop: hp(3),
  },
  footer: {
    marginTop: hp(5),
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontSize: fp(1.5),
    color: '#6C6C7A',
    fontWeight: '500',
  },
  footerLink: {
    fontSize: fp(1.5),
    color: '#7F63FF',
    fontWeight: '700',
  },
});
