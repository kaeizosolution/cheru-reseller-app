import React, {useEffect, useState} from 'react';
import {Alert, Platform, ScrollView, StyleSheet, Text, ToastAndroid, View} from 'react-native';
import Header from '../../components/Header';
import ScreenWrapper from '../../components/ScreenWrapper';
import {fp, hp, wp} from '../../helpers/Dimensions';
import {APIURL} from '../../helpers/Constants';
import {getAccessToken, withAuth} from '../../helpers/Auth';
import {useTranslation} from 'react-i18next';
import '../../i18n';

const ReturnsComponent = ({navigation}) => {
  const {t} = useTranslation();
  const onBack = () => {
    if (navigation?.goBack) {
      navigation.goBack();
    }
  };

  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(false);

  const showToast = msg => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    } else {
      Alert.alert(msg);
    }
  };

  const loadReturns = async () => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${APIURL}/api/v1/vendor/Vendor/returns`, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      console.log('Returns API Status:', res.status);
      console.log('Returns API OK:', res.ok);

      const responseText = await res.text();
      console.log('Returns API Raw Response:', responseText);

      let json;
      try {
        json = JSON.parse(responseText);
      } catch (e) {
        console.log('Failed to parse JSON:', e);
        showToast(t('Invalid API response format'));
        return;
      }
      
      console.log('Returns API Parsed JSON:', json);
      
      const ok = res.ok && json && (json.status === 1 || json.status === true || json.success === true || json.status === 'success' || Array.isArray(json?.data));

      if (!ok) {
        const msg = (json && (json.message || json.error)) || t('Failed to load returns (Status: {{status}})', {status: res.status});
        showToast(msg);
        console.log('Returns API Error:', json);
        return;
      }

      const returnsData = json?.data || json?.returns || json || [];
      setReturns(Array.isArray(returnsData) ? returnsData : []);
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReturns();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getStatusColor = status => {
    const statusLower = String(status || '').toLowerCase();
    if (statusLower.includes('accepted') || statusLower.includes('completed') || statusLower.includes('success') || statusLower.includes('primary')) {
      return '#059669';
    }
    if (statusLower.includes('requested') || statusLower.includes('initiated') || statusLower.includes('warning')) {
      return '#F59E0B';
    }
    if (statusLower.includes('rejected') || statusLower.includes('danger') || statusLower.includes('secondary')) {
      return '#DC2626';
    }
    return '#6C6C7A';
  };

  const getStatusText = status => {
    const statusLower = String(status || '').toLowerCase();
    if (statusLower.includes('accepted')) return t('Accepted');
    if (statusLower.includes('completed')) return t('Completed');
    if (statusLower.includes('requested')) return t('Requested');
    if (statusLower.includes('initiated')) return t('Initiated');
    if (statusLower.includes('rejected')) return t('Rejected');
    if (!status || status === 'Unknown') return t('Unknown');
    return status;
  };

  const extractStatusFromHtml = statusHtml => {
    if (!statusHtml) return 'Unknown';
    const match = statusHtml.match(/>([^<]+)</);
    return match ? match[1].trim() : 'Unknown';
  };

  return (
    <ScreenWrapper
      topColor="#3F2E93"
      bottomColor="#FFFFFF"
      barStyle="light-content"
      backgroundColor="#FFFFFF">
      <Header title={t('Returns')} onBack={onBack} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.center}>
            <Text style={styles.loadingText}>{t('Loading...')}</Text>
          </View>
        ) : returns.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.emptyText}>{t('No returns found')}</Text>
          </View>
        ) : (
          returns.map((ret, index) => {
            const statusText = extractStatusFromHtml(ret.status_html);
            return (
              <View key={index} style={styles.returnCard}>
                <View style={styles.returnHeader}>
                  <Text style={styles.returnId}>{t('Return Id: {{id}}', {id: ret.return_id || '-'})}</Text>
                  <View style={[styles.statusBadge, {backgroundColor: getStatusColor(statusText)}]}>
                    <Text style={styles.statusBadgeText}>
                      {getStatusText(statusText)}
                    </Text>
                  </View>
                </View>
                <Text style={styles.fieldLabel}>{t('Order Id: {{id}}', {id: ret.order_id || '-'})}</Text>
                <Text style={styles.fieldLabel}>{t('Product: {{name}}', {name: ret.product_name || '-'})}</Text>
                <Text style={styles.fieldLabel}>{t('Reason: {{reason}}', {reason: ret.reason || '-'})}</Text>
                <Text style={styles.fieldLabel}>{t('Request Raised: {{date}}', {date: ret.created_at_date || '-'})}</Text>
              </View>
            );
          })
        )}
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
  returnCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: wp(3),
    padding: wp(4),
    marginBottom: hp(1.5),
    borderWidth: 1,
    borderColor: '#E6E8F0',
  },
  returnHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(1),
  },
  returnId: {
    fontSize: fp(1.3),
    fontWeight: '700',
    color: '#111118',
  },
  statusBadge: {
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
    borderRadius: wp(2),
  },
  statusBadgeText: {
    fontSize: fp(1.1),
    fontWeight: '600',
    color: '#FFFFFF',
    textTransform: 'capitalize',
  },
  fieldLabel: {
    fontSize: fp(1.2),
    color: '#6C6C7A',
    marginBottom: hp(0.5),
  },
});

const Returns = withAuth(ReturnsComponent);

export default Returns;
