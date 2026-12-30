import {StyleSheet, Text, View, ScrollView, Pressable, Alert, Platform, ToastAndroid} from 'react-native';
import React, {useEffect, useState} from 'react';
import {hp, wp, fp} from '../../helpers/Dimensions';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import ScreenWrapper from '../../components/ScreenWrapper';
import {WARNINGICON} from '../../assets/Icon';
import {useNavigation} from '@react-navigation/native';
import {APIURL} from '../../helpers/Constants';
import {getAccessToken, withAuth} from '../../helpers/Auth';
import {useTranslation} from 'react-i18next';
import '../../i18n';

const formatNumber = num => {
  if (num === null || num === undefined || num === '') return '0';
  const parts = String(num).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
};

const HEALTH_COLORS = {
  'var(--danger)': '#DC2626',
  'var(--warning)': '#F59E0B',
  'var(--success)': '#059669',
};

const DashboardComponent = () => {
  const {t} = useTranslation();
  const navigation = useNavigation();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(false);

  const showToast = msg => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    } else {
      Alert.alert(msg);
    }
  };

  const loadDashboard = async () => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${APIURL}/api/v1/vendor/dashboard`, {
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

      const ok = res.ok && json && (json.status === 1 || json.status === true || json.success === true);

      if (!ok) {
        const msg = (json && (json.message || json.error)) || t('Failed to load dashboard (Status: {{status}})', {status: res.status});
        showToast(msg);
        return;
      }

      setDashboard(json?.data || null);
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currencySymbol = dashboard?.currency_symbol || '$';
  const salesHistory = Array.isArray(dashboard?.salevalue_past7days) ? dashboard.salevalue_past7days : [];
  const maxSaleValue = Math.max(1, ...salesHistory.map(item => Number(item?.value ?? item) || 0));
  const healthScore = Number(dashboard?.health_score) || 0;
  const healthColor = HEALTH_COLORS[dashboard?.health_color] || '#3F2E93';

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

  const handleCartPress = () => {
    console.log('Cart pressed');
  };

  const handleProfilePress = () => {
    navigation.navigate('My');
  };

  return (
    <ScreenWrapper 
      topColor="#3F2E93" 
      bottomColor="#FFFFFF" 
      barStyle="light-content"
      backgroundColor="#F5F6FA"
    >
      <View style={styles.container}>
        <Header
          title={t('Dashboard')}
          showCart
          showProfile
          onCartPress={handleCartPress}
          onProfilePress={handleProfilePress}
        />
        <View style={styles.contentContainer}>
          {loading && !dashboard ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>{t('Loading...')}</Text>
            </View>
          ) : (
          <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
            {/* Key Metrics Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('Key Metrics')}</Text>
              <View style={styles.metricsGrid}>
                <View style={styles.metricCard}>
                  <Text style={styles.metricLabel}>{t('Orders')}</Text>
                  <Text style={styles.metricValue}>{dashboard?.total_orders ?? '-'}</Text>
                  <Text style={styles.metricSubtext}>{t('{{value}}% vs last week', {value: dashboard?.orders_trend_pct ?? 0})}</Text>
                </View>
                <View style={styles.metricCard}>
                  <Text style={styles.metricLabel}>{t('Sales Value')}</Text>
                  <Text style={styles.metricValue}>{currencySymbol}{formatNumber(dashboard?.total_earnings ?? 0)}</Text>
                  <Text style={styles.metricSubtext}>{t('{{value}}% vs last month', {value: dashboard?.sales_trend_pct ?? 0})}</Text>
                </View>
                <View style={styles.metricCard}>
                  <Text style={styles.metricLabel}>{t('Products')}</Text>
                  <Text style={styles.metricValue}>{dashboard?.total_products ?? '-'}</Text>
                  <Text style={styles.metricSubtext}>{t('Current Inventory')}</Text>
                </View>
                <View style={styles.metricCard}>
                  <Text style={styles.metricLabel}>{t('Next Payout')}</Text>
                  <Text style={styles.metricValue}>{t('Est. {{amount}}', {amount: `${currencySymbol}${formatNumber(dashboard?.estimated_payout ?? 0)}`})}</Text>
                  <Text style={styles.metricSubtext}>{dashboard?.next_payout_date ?? '-'}</Text>
                </View>
              </View>
            </View>

            {/* Action Required Section */}
            <View style={styles.section}>
              <View style={styles.actionHeader}>
                <Text style={styles.sectionTitle}>{t('Action Required')}</Text>
                <View style={styles.warningIconContainer}>
                  <Text style={styles.warningIcon}>⚠</Text>
                </View>
              </View>
              <View style={styles.actionCards}>
                <View style={styles.actionCard}>
                  <Text style={styles.actionValue}>{dashboard?.unpaid_invoices_count ?? 0}</Text>
                  <Text style={styles.actionLabel}>{t('Unpaid Invoices')}</Text>
                </View>
                <View style={styles.actionCard}>
                  <Text style={styles.actionValue}>{dashboard?.out_of_stock_count ?? 0}</Text>
                  <Text style={styles.actionLabel}>{t('Out of Stock')}</Text>
                </View>
                <View style={styles.actionCard}>
                  <Text style={styles.actionValue}>{dashboard?.returns_pending_count ?? 0}</Text>
                  <Text style={styles.actionLabel}>{t('Returns Pending')}</Text>
                </View>
              </View>
            </View>

            {/* Sales Performance Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('Sales Performance (Last 7 Days)')}</Text>
              <View style={styles.chartContainer}>
                <Text style={styles.chartLabel}>{t('Sales ({{symbol}})', {symbol: currencySymbol})}</Text>
                {salesHistory.length === 0 ? (
                  <View style={styles.chartEmpty}>
                    <Text style={styles.chartEmptyText}>{t('No sales data available yet')}</Text>
                  </View>
                ) : (
                  <View style={styles.barChart}>
                    {salesHistory.map((item, index) => {
                      const value = Number(item?.value ?? item) || 0;
                      const label = item?.date ?? item?.day ?? `D${index + 1}`;
                      return (
                        <View key={index} style={styles.barColumn}>
                          <View style={[styles.bar, {height: `${Math.max(4, (value / maxSaleValue) * 100)}%`}]} />
                          <Text style={styles.chartLabelText}>{label}</Text>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            </View>

            {/* Vendor Health Score Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('Vendor Health Score')}</Text>
              <View style={styles.healthCard}>
                <View style={styles.healthInfo}>
                  <View style={styles.healthScoreRow}>
                    <Text style={[styles.healthTitle, {color: healthColor}]}>
                      {dashboard?.health_label ? t(dashboard.health_label) : '-'}
                    </Text>
                    <Text style={[styles.healthScoreValue, {color: healthColor}]}>{healthScore}%</Text>
                  </View>
                  <View style={styles.progressBarTrack}>
                    <View style={[styles.progressBarFill, {width: `${healthScore}%`, backgroundColor: healthColor}]} />
                  </View>
                  <Text style={styles.healthSubtitle}>
                    {dashboard?.health_desc ? t(dashboard.health_desc) : ''}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.bottomSpacer} />
          </ScrollView>
          )}
        </View>
        <Footer active="Dashboard" onPress={handleFooterPress} />
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    flex: 1,
  },
  scrollContainer: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: fp(1.6),
    color: '#6B7280',
  },
  section: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(2),
  },
  sectionTitle: {
    fontSize: fp(2),
    fontWeight: '700',
    color: '#111118',
    marginBottom: hp(1.5),
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  metricCard: {
    width: wp(43),
    backgroundColor: '#FFFFFF',
    borderRadius: wp(3),
    padding: wp(4),
    marginBottom: hp(1.5),
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  metricLabel: {
    fontSize: fp(1.4),
    color: '#6B7280',
    marginBottom: hp(0.5),
  },
  metricValue: {
    fontSize: fp(2.2),
    fontWeight: '700',
    color: '#111118',
    marginBottom: hp(0.3),
  },
  metricSubtext: {
    fontSize: fp(1.2),
    color: '#9CA3AF',
  },
  actionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(1.5),
  },
  warningIconContainer: {
    width: wp(6),
    height: wp(6),
    backgroundColor: '#FEF3C7',
    borderRadius: wp(3),
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningIcon: {
    fontSize: fp(2),
    color: '#F59E0B',
  },
  actionCards: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionCard: {
    width: wp(28),
    backgroundColor: '#FFFFFF',
    borderRadius: wp(3),
    padding: wp(3),
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  actionValue: {
    fontSize: fp(2.5),
    fontWeight: '700',
    color: '#DC2626',
    marginBottom: hp(0.3),
  },
  actionLabel: {
    fontSize: fp(1.1),
    color: '#6B7280',
    textAlign: 'center',
  },
  chartContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: wp(3),
    padding: wp(4),
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  chartLabel: {
    fontSize: fp(1.4),
    color: '#6B7280',
    marginBottom: hp(1),
  },
  barChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: hp(18),
    paddingTop: hp(1),
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
  },
  bar: {
    width: wp(5),
    backgroundColor: '#3F2E93',
    borderRadius: wp(1.5),
    marginBottom: hp(0.5),
  },
  chartLabelText: {
    fontSize: fp(1.1),
    color: '#9CA3AF',
  },
  chartEmpty: {
    height: hp(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartEmptyText: {
    fontSize: fp(1.3),
    color: '#9CA3AF',
  },
  healthCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: wp(3),
    padding: wp(4),
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  healthInfo: {
    flex: 1,
  },
  healthScoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(1),
  },
  healthTitle: {
    fontSize: fp(1.6),
    fontWeight: '700',
  },
  healthScoreValue: {
    fontSize: fp(1.8),
    fontWeight: '700',
  },
  progressBarTrack: {
    height: hp(1.2),
    borderRadius: hp(0.6),
    backgroundColor: '#E6E8F0',
    overflow: 'hidden',
    marginBottom: hp(1),
  },
  progressBarFill: {
    height: '100%',
    borderRadius: hp(0.6),
  },
  healthSubtitle: {
    fontSize: fp(1.2),
    color: '#6B7280',
  },
  bottomSpacer: {
    height: hp(2),
  },
});

const Dashboard = withAuth(DashboardComponent);

export default Dashboard;