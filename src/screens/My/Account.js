import React, {useEffect, useState} from 'react';
import {Alert, Image, Platform, Pressable, ScrollView, StyleSheet, Text, ToastAndroid, View} from 'react-native';
import {launchImageLibrary} from 'react-native-image-picker';
import Header from '../../components/Header';
import Buttonyellow from '../../components/Buttonyellow';
import ScreenWrapper from '../../components/ScreenWrapper';
import Textbox from '../../components/Textbox';
import {fp, hp, wp} from '../../helpers/Dimensions';
import {USERBLACKICON} from '../../assets/Icon';
import {APIURL} from '../../helpers/Constants';
import {getAccessToken, withAuth} from '../../helpers/Auth';
import {useTranslation} from 'react-i18next';
import '../../i18n';

const AccountComponent = ({navigation}) => {
  const {t} = useTranslation();
  const onBack = () => {
    if (navigation?.goBack) {
      navigation.goBack();
    }
  };

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [storeName, setStoreName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [zipcode, setZipcode] = useState('');
  const [country, setCountry] = useState('');
  const [documentFront, setDocumentFront] = useState(null);
  const [documentBack, setDocumentBack] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const showToast = msg => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    } else {
      Alert.alert(msg);
    }
  };

  const pickDocumentFront = async () => {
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
        setDocumentFront(result.assets[0]);
      }
    } catch (err) {
      showToast(t('Failed to pick image'));
    }
  };

  const pickDocumentBack = async () => {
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
        setDocumentBack(result.assets[0]);
      }
    } catch (err) {
      showToast(t('Failed to pick image'));
    }
  };

  const onSave = async () => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    const name = String(fullName || '').trim();
    const e = String(email || '').trim();
    const m = String(mobile || '').trim();
    const p = String(password || '').trim();
    const sn = String(storeName || '').trim();
    const addr = String(address || '').trim();
    const c = String(city || '').trim();
    const z = String(zipcode || '').trim();
    const cn = String(country || '').trim();

    if (!name || !e || !m || !p || !sn || !addr || !c || !z || !cn) {
      showToast(t('Please fill all fields'));
      return;
    }

    if (savingProfile) {
      return;
    }

    try {
      setSavingProfile(true);
      const body = new FormData();
      body.append('name', name);
      body.append('email', e);
      body.append('mobile', m);
      body.append('password', p);
      body.append('store_name', sn);
      body.append('address', addr);
      body.append('city', c);
      body.append('zip', z);
      body.append('country', cn);
      
      if (documentFront) {
        body.append('document_front', {
          uri: documentFront.uri,
          type: documentFront.type || 'image/jpeg',
          name: documentFront.fileName || 'document_front.jpg',
        });
      }
      
      if (documentBack) {
        body.append('document_back', {
          uri: documentBack.uri,
          type: documentBack.type || 'image/jpeg',
          name: documentBack.fileName || 'document_back.jpg',
        });
      }

      const res = await fetch(`${APIURL}/api/v1/vendor/profile/update`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
        body,
      });

      const json = await res.json().catch(() => null);
      const ok = res.ok && json && (Number(json.status) === 1 || json.status === true || json.success === true);
      if (!ok) {
        const errorsPayload = json?.errors ?? json?.data?.errors;
        const errFromArray = Array.isArray(errorsPayload) && errorsPayload.length ? String(errorsPayload[0]) : '';
        const msg = errFromArray || (json && (json.message || json.error)) || t('Failed to update profile');
        showToast(msg);
        return;
      }

      showToast(t('Profile has been updated Successfully'));
      navigation?.navigate?.('My');
    } catch (e2) {
      showToast(t('Network error. Please try again'));
    } finally {
      setSavingProfile(false);
    }
  };

  const loadProfile = async () => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    try {
      setLoadingProfile(true);
      const res = await fetch(`${APIURL}/api/v1/vendor/profile`, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      const json = await res.json().catch(() => null);
      const ok = res.ok && json && (Number(json.status) === 1 || json.status === true || json.success === true);
      if (!ok) {
        const msg = (json && (json.message || json.error)) || t('Failed to load profile');
        showToast(msg);
        return;
      }

      const data = json?.data;

      if (data?.name) {
        setFullName(String(data.name));
      }
      if (data?.email != null) {
        setEmail(String(data.email));
      }
      if (data?.mobile != null) {
        setMobile(String(data.mobile));
      }
      if (data?.store_name) {
        setStoreName(String(data.store_name));
      }
      if (data?.address) {
        setAddress(String(data.address));
      }
      if (data?.city) {
        setCity(String(data.city));
      }
      if (data?.zip) {
        setZipcode(String(data.zip));
      }
      if (data?.country) {
        setCountry(String(data.country));
      }
      if (data?.document_front) {
        setDocumentFront({uri: data.document_front});
      }
      if (data?.document_back) {
        setDocumentBack({uri: data.document_back});
      }
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ScreenWrapper
      topColor="#3F2E93"
      bottomColor="#FFFFFF"
      barStyle="light-content"
      backgroundColor="#FFFFFF">
      <Header title={t('Account Details')} onBack={onBack} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.avatarWrap}>
          <View style={styles.avatarCircle}>
            <Image source={USERBLACKICON} style={styles.avatarIcon} />
            <Pressable
              onPress={() => Alert.alert(t('Edit Photo'))}
              style={({pressed}) => [styles.editBadge, pressed && styles.pressed]}>
              <Text style={styles.editText}>✎</Text>
            </Pressable>
          </View>
        </View>

        <Textbox label={t('Full Name')} placeholder={t('Full Name')} value={fullName} onChangeText={setFullName} />
        <Textbox
          label={t('Email')}
          placeholder={t('Email')}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
        />
        <Textbox label={t('Mobile')} placeholder={t('Mobile')} value={mobile} onChangeText={setMobile} keyboardType="number-pad" />
        <Textbox label={t('Password')} placeholder={t('Password')} value={password} onChangeText={setPassword} secureTextEntry />
        <Textbox label={t('Store Name')} placeholder={t('Store Name')} value={storeName} onChangeText={setStoreName} />
        <Textbox label={t('Address')} placeholder={t('Address')} value={address} onChangeText={setAddress} />
        <Textbox label={t('City')} placeholder={t('City')} value={city} onChangeText={setCity} />
        <Textbox label={t('Zipcode')} placeholder={t('Zipcode')} value={zipcode} onChangeText={setZipcode} keyboardType="number-pad" />
        <Textbox label={t('Country')} placeholder={t('Country')} value={country} onChangeText={setCountry} />

        <Pressable style={styles.uploadBtn} onPress={pickDocumentFront}>
          <Text style={styles.uploadText}>
            {documentFront
              ? t('Document Front: {{name}}', {name: documentFront.fileName || t('Selected')})
              : t('Upload Document Front')}
          </Text>
        </Pressable>

        {documentFront && documentFront.uri && (
          <Image source={{uri: documentFront.uri}} style={styles.documentThumbnail} />
        )}

        <Pressable style={styles.uploadBtn} onPress={pickDocumentBack}>
          <Text style={styles.uploadText}>
            {documentBack
              ? t('Document Back: {{name}}', {name: documentBack.fileName || t('Selected')})
              : t('Upload Document Back')}
          </Text>
        </Pressable>

        {documentBack && documentBack.uri && (
          <Image source={{uri: documentBack.uri}} style={styles.documentThumbnail} />
        )}

        <View style={styles.btnWrap}>
          <Buttonyellow
            title={savingProfile ? t('Saving...') : t('Save Changes')}
            onPress={onSave}
            disabled={savingProfile}
          />
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: wp(6),
    paddingTop: hp(2),
    paddingBottom: hp(4),
  },
  avatarWrap: {
    marginBottom: hp(1.2),
  },
  avatarCircle: {
    width: wp(22),
    height: wp(22),
    borderRadius: wp(11),
    backgroundColor: '#F3F4F8',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#E9E8FF',
  },
  avatarIcon: {
    width: wp(9),
    height: wp(9),
    resizeMode: 'contain',
    tintColor: '#111118',
  },
  editBadge: {
    position: 'absolute',
    right: -wp(1),
    top: -wp(1),
    width: wp(6.5),
    height: wp(6.5),
    borderRadius: wp(3.25),
    backgroundColor: '#2C5BFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  editText: {
    color: '#FFFFFF',
    fontSize: fp(1.5),
    fontWeight: '900',
    marginTop: -hp(0.2),
  },
  btnWrap: {
    marginTop: hp(2.2),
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
  documentThumbnail: {
    width: wp(100) - wp(12),
    height: hp(20),
    marginTop: hp(1),
    borderRadius: wp(2),
    resizeMode: 'contain',
    backgroundColor: '#F3F4F8',
  },
  pressed: {
    opacity: 0.8,
  },
});

const Account = withAuth(AccountComponent);

export default Account;
