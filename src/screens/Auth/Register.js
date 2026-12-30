import React, {useState} from 'react';
import {Alert, Image, Platform, Pressable, ScrollView, StyleSheet, Text, ToastAndroid, View} from 'react-native';
import ScreenWrapper from '../../components/ScreenWrapper';
import {launchImageLibrary} from 'react-native-image-picker';
import {LOGO} from '../../assets/Icon';
import Button from '../../components/Button';
import Textbox from '../../components/Textbox';
import LanguageSelector from '../../components/LanguageSelector';
import {fp, hp, wp} from '../../helpers/Dimensions';
import {APIURL} from '../../helpers/Constants';
import {setAccessToken} from '../../helpers/Auth';
import {useTranslation} from 'react-i18next';
import '../../i18n';

const Register = ({navigation}) => {
  const {t} = useTranslation();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [storeName, setStoreName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [zipcode, setZipcode] = useState('');
  const [country, setCountry] = useState('');
  const [idProof, setIdProof] = useState(null); 
  const [addressProof, setAddressProof] = useState(null);
  const [loading, setLoading] = useState(false);

  const showToast = msg => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    } else {
      Alert.alert(msg);
    }
  };

  const pickIdProof = async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
      });

      if (result.didCancel) {
        return;
      }

      if (result.errorCode) {
        showToast(t('Failed to pick image'));
        return;
      }

      if (result.assets && result.assets.length > 0) {
        setIdProof(result.assets[0]);
      }
    } catch (err) {
      showToast(t('Failed to pick image'));
    }
  };

  const pickAddressProof = async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
      });

      if (result.didCancel) {
        return;
      }

      if (result.errorCode) {
        showToast(t('Failed to pick image'));
        return;
      }

      if (result.assets && result.assets.length > 0) {
        setAddressProof(result.assets[0]);
      }
    } catch (err) {
      showToast(t('Failed to pick image'));
    }
  };

  const onSignUp = async () => {
    const name = fullName.trim();
    const e = email.trim();
    const m = mobile.trim();
    const p = password.trim();
    const sn = storeName.trim();
    const addr = address.trim();
    const c = city.trim();
    const z = zipcode.trim();
    const cn = country.trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!name) {
      showToast(t('Full Name is empty'));
      return;
    }
    if (!m) {
      showToast(t('Mobile is empty'));
      return;
    }
    if (!e) {
      showToast(t('Email is empty'));
      return;
    }
    if (!emailRegex.test(e)) {
      showToast(t('Please enter valid email address'));
      return;
    }
    if (!p) {
      showToast(t('Password is empty'));
      return;
    }
    if (!sn) {
      showToast(t('Store Name is empty'));
      return;
    }
    if (!addr) {
      showToast(t('Address is empty'));
      return;
    }
    if (!c) {
      showToast(t('City is empty'));
      return;
    }
    if (!z) {
      showToast(t('Zipcode is empty'));
      return;
    }
    if (!cn) {
      showToast(t('Country is empty'));
      return;
    }
    if (!idProof) {
      showToast(t('Upload Id Proof is empty'));
      return;
    }
    if (!addressProof) {
      showToast(t('Upload Address Proof is empty'));
      return;
    }

    if (loading) {
      return;
    }

    try {
      setLoading(true);
      const body = new FormData();
      body.append('name', name);
      body.append('mobile', m);
      body.append('email', e);
      body.append('password', p);
      body.append('store_name', sn);
      body.append('address', addr);
      body.append('city', c);
      body.append('zip', z);
      body.append('country', cn);
      body.append('document_front', {
        uri: idProof.uri,
        type: idProof.type || 'image/jpeg',
        name: idProof.fileName || 'document_front.jpg',
      });
      body.append('document_back', {
        uri: addressProof.uri,
        type: addressProof.type || 'image/jpeg',
        name: addressProof.fileName || 'document_back.jpg',
      });

      const res = await fetch(`${APIURL}/api/v1/vendor/register`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'multipart/form-data',
        },
        body,
      });

      const json = await res.json().catch(() => null);
      const ok = res.ok && json && (json.status === 1 || json.status === true || json.success === true);

      if (!ok) {
        const msg = json?.message || json?.error || t('Register failed');
        showToast(msg);
        return;
      }

      showToast((json && json.message) || t('Sign up has been successfully done'));

      const loginRes = await fetch(`${APIURL}/api/v1/vendor/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: e,
          password: p,
        }),
      });

      const loginJson = await loginRes.json().catch(() => null);
      const loginOk = loginRes.ok && loginJson && (loginJson.status === 1 || loginJson.status === true || loginJson.success === true);

      if (!loginOk) {
        showToast(t('Registration successful but login failed. Please login manually.'));
        setTimeout(() => {
          navigation?.navigate?.('Login');
        }, 700);
        return;
      }

      const token =
        loginJson?.data?.access_token ??
        loginJson?.data?.token ??
        loginJson?.data?.data?.access_token ??
        loginJson?.data?.data?.token ??
        loginJson?.access_token ??
        loginJson?.token;

      if (!token) {
        showToast(t('Registration successful but login failed. Please login manually.'));
        setTimeout(() => {
          navigation?.navigate?.('Login');
        }, 700);
        return;
      }

      setAccessToken(token);

      setTimeout(() => {
        navigation?.reset({
          index: 0,
          routes: [{name: 'Dashboard'}],
        });
      }, 700);
    } catch (e2) {
      showToast(t('Network error. Please try again'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenWrapper topColor="#FFFFFF" bottomColor="#FFFFFF" barStyle="dark-content" backgroundColor="#FFFFFF">
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <LanguageSelector style={styles.languageSelector} />
        <Image source={LOGO} style={styles.logo} />
        <Text style={styles.brand}>{t('Reseller')}</Text>

        <Text style={styles.heading}>{t('Sign Up')}</Text>
        <Text style={styles.subheading}>& Start Shopping</Text>

        <View style={styles.form}>
          <Textbox
            placeholder={t('Full Name')}
            value={fullName}
            onChangeText={setFullName}
            style={styles.textboxWrap}
            inputStyle={styles.textbox}
          />

          <Textbox
            placeholder={t('Mobile')}
            value={mobile}
            onChangeText={setMobile}
            style={styles.textboxWrap}
            inputStyle={styles.textbox}
            autoCapitalize="none"
            keyboardType="number-pad"
          />

          <Textbox
            placeholder={t('Email')}
            value={email}
            onChangeText={setEmail}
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
            secureTextEntry
          />

          <Textbox
            placeholder={t('Store Name')}
            value={storeName}
            onChangeText={setStoreName}
            style={styles.textboxWrap}
            inputStyle={styles.textbox}
          />

          <Textbox
            placeholder={t('Address')}
            value={address}
            onChangeText={setAddress}
            style={styles.textboxWrap}
            inputStyle={styles.textbox}
          />

          <Textbox
            placeholder={t('City')}
            value={city}
            onChangeText={setCity}
            style={styles.textboxWrap}
            inputStyle={styles.textbox}
          />

          <Textbox
            placeholder={t('Zipcode')}
            value={zipcode}
            onChangeText={setZipcode}
            style={styles.textboxWrap}
            inputStyle={styles.textbox}
            keyboardType="number-pad"
          />

          <Textbox
            placeholder={t('Country')}
            value={country}
            onChangeText={setCountry}
            style={styles.textboxWrap}
            inputStyle={styles.textbox}
          />

          <Pressable style={styles.uploadBtn} onPress={pickIdProof}>
            <Text style={styles.uploadText}>
              {idProof ? t('ID Proof: {{name}}', {name: idProof.fileName}) : t('Upload Id Proof')}
            </Text>
          </Pressable>

          <Pressable style={styles.uploadBtn} onPress={pickAddressProof}>
            <Text style={styles.uploadText}>
              {addressProof ? t('Address Proof: {{name}}', {name: addressProof.fileName}) : t('Upload Address Proof')}
            </Text>
          </Pressable>

          <Button
            title={loading ? t('Signing Up...') : t('Sign Up')}
            onPress={onSignUp}
            style={styles.signUpBtn}
            disabled={loading}
          />

          <View style={styles.footer}>
            <Text style={styles.footerText}>{t('Already have an account? ')}</Text>
            <Pressable onPress={() => navigation?.navigate?.('Login')}>
              <Text style={styles.footerLink}>{t('Sign in')}</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
};

export default Register;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: wp(8),
    paddingTop: hp(4),
    paddingBottom: hp(4),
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
    marginBottom: hp(3),
  },
  heading: {
    fontSize: fp(2.2),
    fontWeight: '800',
    color: '#111118',
    textAlign: 'center',
  },
  subheading: {
    fontSize: fp(1.8),
    fontWeight: '600',
    color: '#111118',
    textAlign: 'center',
    marginTop: hp(0.8),
  },
  form: {
    marginTop: hp(3),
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
  signUpBtn: {
    marginTop: hp(3),
  },
  footer: {
    marginTop: hp(2),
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
  uploadBtn: {
    marginTop: hp(1.6),
    height: hp(5.2),
    backgroundColor: '#EEF2FF',
    borderRadius: wp(2.5),
    justifyContent: 'center',
    paddingHorizontal: wp(4),
    borderWidth: 1,
    borderColor: '#E6E8F0',
  },
  uploadText: {
    fontSize: fp(1.5),
    color: '#6C6C7A',
  },
});
