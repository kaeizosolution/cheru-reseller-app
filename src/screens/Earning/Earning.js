import React, { useEffect, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, ToastAndroid, View, Pressable } from 'react-native';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import ScreenWrapper from '../../components/ScreenWrapper';
import { fp, hp, wp } from '../../helpers/Dimensions';
import { APIURL } from '../../helpers/Constants';
import { getAccessToken, withAuth } from '../../helpers/Auth';
import {useTranslation} from 'react-i18next';
import '../../i18n';

const EarningComponent = ({ navigation }) => {
  const {t} = useTranslation();
  const onBack = () => {
    if (navigation?.goBack) {
      navigation.goBack();
    }
  };

  const [earnings, setEarnings] = useState([]);
  const [loading, setLoading] = useState(false);

  const showToast = msg => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    } else {
      Alert.alert(msg);
    }
  };

  const loadEarnings = async () => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${APIURL}/api/v1/vendor/Vendor/earnings`, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      const responseText = await res.text();
      let json;
      try {
        json = JSON.parse(responseText);
      } catch (e) {
        showToast(t('Invalid API response format'));
        return;
      }

      const ok = res.ok && json && (json.status === 1 || json.status === true || json.success === true || json.status === 'success' || Array.isArray(json?.data));

      if (!ok) {
        const msg = (json && (json.message || json.error)) || t('Failed to load earnings (Status: {{status}})', {status: res.status});
        showToast(msg);
        return;
      }

      const earningsData = json?.data || json?.earnings || json || [];
      setEarnings(Array.isArray(earningsData) ? earningsData : []);
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEarnings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCartPress = () => {
    console.log('Cart pressed');
  };

  const handleProfilePress = () => {
    navigation.navigate('My');
  };

  const handleFooterPress = (key) => {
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

  const handleViewInvoice = earning => {
    console.log('View invoice', earning.order_uid);
  };

  return (
    <ScreenWrapper
      topColor="#3F2E93"
      bottomColor="#FFFFFF"
      barStyle="light-content"
      backgroundColor="#FFFFFF">
      <Header
        title={t('Earning')}
        showCart
        showProfile
        onCartPress={handleCartPress}
        onProfilePress={handleProfilePress}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.subtitle}>
          {t('Track all your earnings and commission payouts in one place.')}
        </Text>

        {loading ? (
          <View style={styles.center}>
            <Text style={styles.loadingText}>{t('Loading...')}</Text>
          </View>
        ) : earnings.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.emptyText}>{t('No earnings found')}</Text>
          </View>
        ) : (
          earnings.map((earning, index) => (
            <View
              key={index}
              style={[styles.earningCard, index === earnings.length - 1 && styles.lastCard]}>
              <View style={styles.earningRow}>
                <View style={styles.earningInfo}>
                  <Text style={styles.orderId}>{t('Order #{{id}}', {id: earning.order_uid || '-'})}</Text>
                  <Text style={styles.orderMeta}>
                    {t('Paid on ')}<Text style={styles.orderMetaBold}>{earning.paid_date || '-'}</Text>
                  </Text>
                  <Text style={styles.orderMeta}>
                    {t('{{amount}} Order Amount', {amount: `$${earning.total_earning || '0'}`})}  |  {t('{{amount}} Commission', {amount: `$${earning.commission_val || '0'}`})}
                  </Text>
                  <View style={styles.statusRow}>
                    <Text style={styles.statusLabel}>{t('Your Earning ')}</Text>
                    <View style={styles.statusBadge}>
                      <Text style={styles.statusBadgeText}>${earning.vendor_earning || '0'}</Text>
                    </View>
                  </View>
                </View>
                <View style={styles.actionButtons}>
                  <Text style={styles.paymentModeCaption}>{t('via {{mode}}', {mode: earning.payment_mode || '-'})}</Text>
                  <Pressable
                    onPress={() => handleViewInvoice(earning)}
                    style={({ pressed }) => [styles.outlineBtn, pressed && styles.btnPressed]}>
                    <Text style={styles.outlineBtnText}>{t('View Invoice')}</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>
      <Footer active="Earning" onPress={handleFooterPress} />
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: wp(5),
    paddingTop: hp(2),
    paddingBottom: hp(4),
  },
  subtitle: {
    fontSize: fp(1.3),
    color: '#3C3C43',
    fontWeight: '600',
    marginBottom: hp(2),
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: hp(10),
  },
  loadingText: {
    fontSize: fp(1.5),
    color: '#6C6C7A',
  },
  emptyText: {
    fontSize: fp(1.5),
    color: '#6C6C7A',
  },
  earningCard: {
    paddingVertical: hp(2),
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFF5',
  },
  lastCard: {
    borderBottomWidth: 0,
  },
  earningRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  earningInfo: {
    flex: 1,
    paddingRight: wp(3),
  },
  orderId: {
    fontSize: fp(1.5),
    fontWeight: '700',
    color: '#111118',
    marginBottom: hp(0.5),
  },
  orderMeta: {
    fontSize: fp(1.2),
    color: '#6C6C7A',
    marginBottom: hp(0.3),
  },
  orderMetaBold: {
    color: '#111118',
    fontWeight: '700',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: hp(0.5),
  },
  statusLabel: {
    fontSize: fp(1.2),
    color: '#6C6C7A',
  },
  statusBadge: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.3),
    borderRadius: wp(3),
    alignSelf: 'flex-start',
  },
  statusBadgeText: {
    fontSize: fp(1.05),
    fontWeight: '600',
    color: '#059669',
  },
  actionButtons: {
    alignItems: 'stretch',
  },
  paymentModeCaption: {
    fontSize: fp(1.1),
    color: '#9CA3AF',
    marginBottom: hp(1),
    textAlign: 'center',
  },
  outlineBtn: {
    borderWidth: 1,
    borderColor: '#3F2E93',
    borderRadius: wp(5),
    paddingVertical: hp(0.9),
    paddingHorizontal: wp(3.5),
    alignItems: 'center',
    minWidth: wp(28),
  },
  btnPressed: {
    opacity: 0.7,
  },
  outlineBtnText: {
    fontSize: fp(1.15),
    fontWeight: '600',
    color: '#3F2E93',
  },
});

const Earning = withAuth(EarningComponent);

export default Earning;
