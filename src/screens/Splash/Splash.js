import React, {useEffect} from 'react';
import {Image, StatusBar, StyleSheet, Text, View} from 'react-native';
import {LOGO} from '../../assets/Icon';
import {fp, hp, wp} from '../../helpers/Dimensions';
import {getAccessToken} from '../../helpers/Auth';
import {useTranslation} from 'react-i18next';
import '../../i18n';

const Splash = ({navigation}) => {
  const {t} = useTranslation();
  useEffect(() => {
    const checkAuth = async () => {
      const token = await getAccessToken();
      if (token) {
        if (navigation?.replace) {
          navigation.replace('Dashboard');
        }
      } else {
        if (navigation?.replace) {
          navigation.replace('Login');
        }
      }
    };

    const timer = setTimeout(() => {
      checkAuth();
    }, 1800);

    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.root}>
      <StatusBar backgroundColor={styles.root.backgroundColor} barStyle="light-content" />

      <View style={styles.center}>
        <Image source={LOGO} style={styles.logo} />

        <Text style={styles.title}>{t('Shop Smart')}</Text>
        <Text style={styles.subtitle}>{t('Discover products, deals & more')}</Text>
        <Text style={styles.title}>{t('Reseller')}</Text>
      </View>
    </View>
  );
};

export default Splash;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#3F2E93',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: wp(8),
  },
  logo: {
    width: wp(60),
    height: hp(18),
    resizeMode: 'contain',
    marginBottom: hp(4),
  },
  title: {
    color: '#FFFFFF',
    fontSize: fp(2.8),
    fontWeight: '800',
    marginBottom: hp(1),
  },
  subtitle: {
    color: '#DAD7F3',
    fontSize: fp(1.6),
    fontWeight: '500',
  },
});