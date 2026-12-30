import React, {useState} from 'react';
import {Alert, Platform, ScrollView, StyleSheet, Text, ToastAndroid, View} from 'react-native';
import Header from '../../components/Header';
import Buttonyellow from '../../components/Buttonyellow';
import ScreenWrapper from '../../components/ScreenWrapper';
import Textbox from '../../components/Textbox';
import {fp, hp, wp} from '../../helpers/Dimensions';
import {APIURL} from '../../helpers/Constants';
import {getAccessToken, withAuth} from '../../helpers/Auth';
import {useTranslation} from 'react-i18next';
import '../../i18n';

const ChangePasswordComponent = ({navigation}) => {
  const {t} = useTranslation();
  const onBack = () => {
    if (navigation?.goBack) {
      navigation.goBack();
    }
  };

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const showToast = msg => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    } else {
      Alert.alert(msg);
    }
  };

  const onUpdatePassword = async () => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    const np = String(newPassword || '').trim();
    const cp = String(confirmPassword || '').trim();

    if (!np) {
      showToast(t('New Password field is empty'));
      return;
    }
    if (!cp) {
      showToast(t('Confirm Password field is empty'));
      return;
    }
    if (np !== cp) {
      showToast(t('New Password and Confirm Password are not same'));
      return;
    }
    if (updatingPassword) {
      return;
    }

    try {
      setUpdatingPassword(true);
      const body = new FormData();
      body.append('new_password', np);
      body.append('confirm_password', cp);

      const res = await fetch(`${APIURL}/vendor/profile/change_password`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body,
      });

      const json = await res.json().catch(() => null);
      const ok = res.ok && json && (Number(json.status) === 1 || json.status === true || json.success === true);

      if (!ok) {
        const msg = json?.message || json?.error || t('Failed to update password');
        showToast(msg);
        return;
      }

      showToast(t('Password Changed Successfully'));
      navigation?.navigate?.('My');
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <ScreenWrapper
      topColor="#3F2E93"
      bottomColor="#FFFFFF"
      barStyle="light-content"
      backgroundColor="#FFFFFF">
      <Header title={t('Change Password')} onBack={onBack} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>{t('Keep your account secure')}</Text>
        <Text style={styles.sectionDesc}>{t('Use at least 8 characters, with a mix of letters and numbers.')}</Text>

        <Textbox label={t('New Password')} placeholder={t('New Password')} value={newPassword} onChangeText={setNewPassword} secureTextEntry />
        <Textbox
          label={t('Confirm Password')}
          placeholder={t('Confirm Password')}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
        />

        <View style={styles.btnWrap}>
          <Buttonyellow
            title={updatingPassword ? t('Changing...') : t('Change Password')}
            onPress={onUpdatePassword}
            disabled={updatingPassword}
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
  sectionTitle: {
    fontSize: fp(1.35),
    fontWeight: '900',
    color: '#111118',
  },
  sectionDesc: {
    marginTop: hp(0.7),
    fontSize: fp(1.2),
    fontWeight: '500',
    color: '#6C6C7A',
  },
  btnWrap: {
    marginTop: hp(2.2),
  },
});

const ChangePassword = withAuth(ChangePasswordComponent);

export default ChangePassword;
