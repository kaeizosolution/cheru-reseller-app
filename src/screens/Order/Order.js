import React, {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, Text, View, Pressable, Alert, Platform, ToastAndroid, Modal, TextInput, Image} from 'react-native';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import ScreenWrapper from '../../components/ScreenWrapper';
import {fp, hp, wp} from '../../helpers/Dimensions';
import {APIURL} from '../../helpers/Constants';
import {getAccessToken, withAuth} from '../../helpers/Auth';
import {useTranslation} from 'react-i18next';
import '../../i18n';

const TABS = [
  {key: 'pending', label: 'Pending'},
  {key: 'inprogress', label: 'In Process'},
  {key: 'shipped', label: 'Shipped'},
  {key: 'completed', label: 'Completed'},
  {key: 'cancelled', label: 'Cancelled'},
];

const TAB_STATUS_STYLES = {
  pending: {bg: '#FEF3C7', text: '#F59E0B'},
  inprogress: {bg: '#DBEAFE', text: '#2563EB'},
  shipped: {bg: '#EDE9FE', text: '#4F46E5'},
  completed: {bg: '#D1FAE5', text: '#059669'},
  cancelled: {bg: '#FEE2E2', text: '#DC2626'},
};

const EMPTY_ORDERS = {pending: [], inprogress: [], shipped: [], completed: [], cancelled: []};

const formatNumber = num => {
  if (num === null || num === undefined || num === '') return '0';
  const parts = String(num).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
};

// Raw API status values ("cancelled", "in_process") -> label used as translation key
const toLabel = value =>
  String(value || '')
    .replace(/_/g, ' ')
    .replace(/^\w/, c => c.toUpperCase());

const OrderComponent = ({navigation}) => {
  const {t} = useTranslation();
  const [activeTab, setActiveTab] = useState('pending');
  const [orders, setOrders] = useState(EMPTY_ORDERS);
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [reasonDropdownOpen, setReasonDropdownOpen] = useState(false);
  const [cancelComment, setCancelComment] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [detailsTarget, setDetailsTarget] = useState(null);
  const [orderDetail, setOrderDetail] = useState(null);
  const [orderDetailLoading, setOrderDetailLoading] = useState(false);
  const [cancelReasons, setCancelReasons] = useState([]);
  const [cancelReasonsLoading, setCancelReasonsLoading] = useState(false);

  const showToast = msg => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    } else {
      Alert.alert(msg);
    }
  };

  const loadOrders = async () => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${APIURL}/api/v1/vendor/order_list`, {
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
        const msg = (json && (json.message || json.error)) || t('Failed to load orders (Status: {{status}})', {status: res.status});
        showToast(msg);
        return;
      }

      setOrders({...EMPTY_ORDERS, ...(json?.data || {})});
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredOrders = orders[activeTab] || [];

  const handleCartPress = () => {
    console.log('Cart pressed');
  };

  const handleProfilePress = () => {
    navigation.navigate('My');
  };

  const handleFooterPress = key => {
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

  const updateOrderItemStatus = async (item, orderType) => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    try {
      setUpdatingId(item.id);
      const body = new FormData();
      body.append('item_id', item.id);
      body.append('order_type', orderType);

      const res = await fetch(`${APIURL}/api/v1/vendor/update_order_item_status`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body,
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
        const msg = (json && (json.message || json.error)) || t('Failed to update order (Status: {{status}})', {status: res.status});
        showToast(msg);
        return;
      }

      showToast(json.message || t('Order updated'));
      loadOrders();
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMoveToInProcess = item => {
    updateOrderItemStatus(item, 'in_process');
  };

  const handleMarkShipped = item => {
    updateOrderItemStatus(item, 'shipped');
  };

  const handleMarkDelivered = item => {
    updateOrderItemStatus(item, 'delivered');
  };

  const fetchOrderDetail = async orderId => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    try {
      setOrderDetailLoading(true);
      const body = new FormData();
      body.append('order_id', orderId);

      const res = await fetch(`${APIURL}/api/v1/vendor/order/detail`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body,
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
        const msg = (json && (json.message || json.error)) || t('Failed to load order details');
        showToast(msg);
        return;
      }

      setOrderDetail(json?.data || null);
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setOrderDetailLoading(false);
    }
  };

  const handleViewDetails = item => {
    setDetailsTarget(item);
    setOrderDetail(null);
    fetchOrderDetail(item.order_id);
  };

  const closeDetailsModal = () => {
    setDetailsTarget(null);
    setOrderDetail(null);
  };

  const fetchCancelReasons = async () => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    try {
      setCancelReasonsLoading(true);
      const res = await fetch(`${APIURL}/api/v1/vendor/order/cancel-reasons`, {
        method: 'POST',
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
        const msg = (json && (json.message || json.error)) || t('Failed to load cancel reasons');
        showToast(msg);
        return;
      }

      setCancelReasons(json?.data || []);
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setCancelReasonsLoading(false);
    }
  };

  const handleCancelItem = item => {
    setCancelTarget(item);
    setCancelReason('');
    setReasonDropdownOpen(false);
    setCancelComment('');
    if (cancelReasons.length === 0) {
      fetchCancelReasons();
    }
  };

  const closeCancelModal = () => {
    if (cancelling) {
      return;
    }
    setCancelTarget(null);
    setReasonDropdownOpen(false);
  };

  const submitCancelOrder = async () => {
    if (!cancelTarget) {
      return;
    }
    if (!cancelReason) {
      showToast(t('Please select a reason'));
      return;
    }

    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    try {
      setCancelling(true);
      const body = new FormData();
      body.append('order_id', cancelTarget.order_id);
      body.append('item_id', cancelTarget.id);
      body.append('reason', cancelReason);
      body.append('comment', cancelComment);

      const res = await fetch(`${APIURL}/api/v1/vendor/cancel_order`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body,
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
        const msg = (json && (json.message || json.error)) || t('Failed to cancel order (Status: {{status}})', {status: res.status});
        showToast(msg);
        return;
      }

      showToast(json.message || t('Order cancelled'));
      setCancelTarget(null);
      setReasonDropdownOpen(false);
      setCancelComment('');
      loadOrders();
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <ScreenWrapper
      topColor="#3F2E93"
      bottomColor="#FFFFFF"
      barStyle="light-content"
      backgroundColor="#FFFFFF">
      <Header
        title={t('My Order')}
        showCart
        showProfile
        onCartPress={handleCartPress}
        onProfilePress={handleProfilePress}
      />

      <View style={styles.tabsRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
          {TABS.map(tab => {
            const isActive = activeTab === tab.key;
            return (
              <Pressable key={tab.key} onPress={() => setActiveTab(tab.key)} style={styles.tabItem}>
                <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>{t(tab.label)}</Text>
                {isActive && <View style={styles.tabUnderline} />}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.subtitle}>
          {t('View, track or manage all your orders in one place.')}
        </Text>

        {loading ? (
          <View style={styles.center}>
            <Text style={styles.loadingText}>{t('Loading...')}</Text>
          </View>
        ) : filteredOrders.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.emptyText}>{t('No orders found')}</Text>
          </View>
        ) : (
          filteredOrders.map((item, index) => {
            const statusStyle = TAB_STATUS_STYLES[activeTab] || {bg: '#F3F4F8', text: '#6C6C7A'};
            return (
              <View
                key={item.id || index}
                style={[styles.orderCard, index === filteredOrders.length - 1 && styles.lastCard]}>
                <View style={styles.orderHeaderRow}>
                  <Text style={styles.orderId} numberOfLines={1} ellipsizeMode="tail">
                    {t('Order #{{id}}', {id: item.order_uid || '-'})}
                  </Text>
                  <View style={styles.headerActions}>
                    {activeTab === 'pending' ? (
                      <>
                        <Pressable
                          disabled={updatingId === item.id}
                          onPress={() => handleMoveToInProcess(item)}
                          style={({pressed}) => [styles.outlineBtn, pressed && styles.btnPressed, updatingId === item.id && styles.btnDisabled]}>
                          <Text style={styles.outlineBtnText}>{t('In Process')}</Text>
                        </Pressable>
                        <Pressable
                          disabled={updatingId === item.id}
                          onPress={() => handleCancelItem(item)}
                          style={({pressed}) => [styles.outlineBtn, styles.cancelBtn, styles.btnSpacing, pressed && styles.btnPressed, updatingId === item.id && styles.btnDisabled]}>
                          <Text style={[styles.outlineBtnText, styles.cancelBtnText]}>{t('Cancel')}</Text>
                        </Pressable>
                      </>
                    ) : (
                      <Pressable
                        onPress={() => handleViewDetails(item)}
                        style={({pressed}) => [styles.outlineBtn, pressed && styles.btnPressed]}>
                        <Text style={styles.outlineBtnText}>{t('View Details')}</Text>
                      </Pressable>
                    )}
                  </View>
                </View>

                <Text style={styles.orderMeta}>
                  {t('Placed on ')}<Text style={styles.orderMetaBold}>{item.date_created_modify || '-'}</Text>
                </Text>
                <Text style={styles.orderMeta}>
                  {item.product_name || item.product_obj?.post_title || '-'}
                </Text>
                <View style={styles.totalRow}>
                  <Text style={styles.orderTotal}>
                    {item.currency_symbol || ''}{formatNumber(item.total_amount ?? item.total ?? 0)}
                  </Text>
                  {activeTab === 'inprogress' ? (
                    <Pressable
                      disabled={updatingId === item.id}
                      onPress={() => handleMarkShipped(item)}
                      style={({pressed}) => [styles.outlineBtn, pressed && styles.btnPressed, updatingId === item.id && styles.btnDisabled]}>
                      <Text style={styles.outlineBtnText}>{t('Shipped')}</Text>
                    </Pressable>
                  ) : activeTab === 'shipped' ? (
                    <Pressable
                      disabled={updatingId === item.id}
                      onPress={() => handleMarkDelivered(item)}
                      style={({pressed}) => [styles.outlineBtn, pressed && styles.btnPressed, updatingId === item.id && styles.btnDisabled]}>
                      <Text style={styles.outlineBtnText}>{t('Mark As Completed')}</Text>
                    </Pressable>
                  ) : activeTab === 'pending' ? (
                    <Pressable
                      onPress={() => handleViewDetails(item)}
                      style={({pressed}) => [styles.outlineBtn, pressed && styles.btnPressed]}>
                      <Text style={styles.outlineBtnText}>{t('View Details')}</Text>
                    </Pressable>
                  ) : null}
                </View>
                <View style={styles.statusRow}>
                  <Text style={styles.statusLabel}>{t('Status ')}</Text>
                  <View style={[styles.statusBadge, {backgroundColor: statusStyle.bg}]}>
                    <Text style={[styles.statusBadgeText, {color: statusStyle.text}]}>
                      {t(TABS.find(tab => tab.key === activeTab)?.label || '')}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
      <Footer active="Order" onPress={handleFooterPress} />

      <Modal visible={!!cancelTarget} transparent animationType="fade" onRequestClose={closeCancelModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('Cancel Order')}</Text>

            <Text style={styles.fieldLabel}>{t('Reason')}</Text>
            <Pressable
              onPress={() => !cancelReasonsLoading && setReasonDropdownOpen(o => !o)}
              style={[styles.selectBox, cancelReasonsLoading && styles.selectBoxDisabled]}>
              <Text style={[styles.selectText, !cancelReason && styles.selectPlaceholder]} numberOfLines={1}>
                {cancelReasonsLoading ? t('Loading...') : cancelReason || t('Select Reason')}
              </Text>
              <Text style={styles.selectChevron}>{reasonDropdownOpen ? '▴' : '▾'}</Text>
            </Pressable>
            {reasonDropdownOpen && !cancelReasonsLoading && (
              <ScrollView style={styles.optionsList} nestedScrollEnabled>
                {cancelReasons.length === 0 ? (
                  <View style={styles.optionItem}>
                    <Text style={styles.optionText}>{t('No reasons available')}</Text>
                  </View>
                ) : (
                  cancelReasons.map(opt => (
                    <Pressable
                      key={opt}
                      onPress={() => {
                        setCancelReason(opt);
                        setReasonDropdownOpen(false);
                      }}
                      style={({pressed}) => [styles.optionItem, pressed && styles.optionItemPressed]}>
                      <Text style={styles.optionText}>{opt}</Text>
                    </Pressable>
                  ))
                )}
              </ScrollView>
            )}

            <Text style={[styles.fieldLabel, styles.commentLabel]}>{t('Comment')}</Text>
            <TextInput
              value={cancelComment}
              onChangeText={setCancelComment}
              placeholder={t('Add a comment (optional)')}
              placeholderTextColor="#A8A8B7"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              style={styles.textarea}
            />

            <View style={styles.modalActions}>
              <Pressable
                disabled={cancelling}
                onPress={closeCancelModal}
                style={({pressed}) => [styles.modalBtn, styles.modalBtnSecondary, pressed && styles.btnPressed]}>
                <Text style={styles.modalBtnSecondaryText}>{t('Close')}</Text>
              </Pressable>
              <Pressable
                disabled={cancelling}
                onPress={submitCancelOrder}
                style={({pressed}) => [
                  styles.modalBtn,
                  styles.modalBtnDanger,
                  pressed && styles.btnPressed,
                  cancelling && styles.btnDisabled,
                ]}>
                <Text style={styles.modalBtnDangerText}>{cancelling ? t('Cancelling...') : t('Cancel Order')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={!!detailsTarget} transparent animationType="fade" onRequestClose={closeDetailsModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('Order Details')}</Text>

            {orderDetailLoading ? (
              <View style={styles.center}>
                <Text style={styles.loadingText}>{t('Loading...')}</Text>
              </View>
            ) : !orderDetail ? (
              <View style={styles.center}>
                <Text style={styles.emptyText}>{t('No details found')}</Text>
              </View>
            ) : (
              <ScrollView style={styles.detailsScroll} nestedScrollEnabled showsVerticalScrollIndicator={false}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('Order ID')}</Text>
                  <Text style={styles.detailValue}>{orderDetail.order?.order_uid || '-'}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('Date')}</Text>
                  <Text style={styles.detailValue}>{orderDetail.order?.date || '-'}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('Payment Method')}</Text>
                  <Text style={styles.detailValue}>{orderDetail.order?.payment_method || '-'}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('Payment Status')}</Text>
                  <Text style={styles.detailValue}>{orderDetail.order?.payment_status ? t(toLabel(orderDetail.order.payment_status)) : '-'}</Text>
                </View>
                <View style={[styles.detailRow, styles.detailRowLast]}>
                  <Text style={styles.detailLabel}>{t('Status')}</Text>
                  <Text style={styles.detailValue}>{orderDetail.order?.status ? t(toLabel(orderDetail.order.status)) : '-'}</Text>
                </View>

                <Text style={styles.detailsSectionTitle}>{t('Items')}</Text>
                {(orderDetail.items || []).map(it => (
                  <View key={it.id} style={styles.detailItemRow}>
                    {it.product_img ? (
                      <Image source={{uri: it.product_img}} style={styles.detailItemImage} />
                    ) : null}
                    <View style={styles.detailItemInfo}>
                      <Text style={styles.detailItemName} numberOfLines={2}>
                        {it.product_name || '-'}
                      </Text>
                      <Text style={styles.detailItemMeta}>
                        {t('Qty {{qty}} x {{price}}', {qty: it.quantity, price: `${it.currency_symbol || ''}${formatNumber(it.unit_price)}`})}
                      </Text>
                      {it.status_label ? (
                        <Text style={styles.detailItemMeta}>{t(it.status_label)}</Text>
                      ) : null}
                    </View>
                    <Text style={styles.detailItemSubtotal}>
                      {it.currency_symbol || ''}{formatNumber(it.subtotal)}
                    </Text>
                  </View>
                ))}

                <Text style={styles.detailsSectionTitle}>{t('Payment Summary')}</Text>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('Subtotal')}</Text>
                  <Text style={styles.detailValue}>
                    {orderDetail.order?.currency_symbol || ''}{formatNumber(orderDetail.order?.subtotal)}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('Shipping')}</Text>
                  <Text style={styles.detailValue}>
                    {orderDetail.order?.currency_symbol || ''}{formatNumber(orderDetail.order?.shipping)}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('Tax')}</Text>
                  <Text style={styles.detailValue}>
                    {orderDetail.order?.currency_symbol || ''}{formatNumber(orderDetail.order?.tax)}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{t('Discount')}</Text>
                  <Text style={styles.detailValue}>
                    {orderDetail.order?.currency_symbol || ''}{formatNumber(orderDetail.order?.discount)}
                  </Text>
                </View>
                <View style={[styles.detailRow, styles.detailRowLast]}>
                  <Text style={styles.detailLabel}>{t('Total')}</Text>
                  <Text style={styles.detailValue}>
                    {orderDetail.order?.currency_symbol || ''}{formatNumber(orderDetail.order?.total)}
                  </Text>
                </View>

                {orderDetail.shipping ? (
                  <>
                    <Text style={styles.detailsSectionTitle}>{t('Shipping Address')}</Text>
                    <Text style={styles.detailAddressText}>{orderDetail.shipping.fullname || '-'}</Text>
                    <Text style={styles.detailAddressText}>{orderDetail.shipping.mobile || '-'}</Text>
                    <Text style={styles.detailAddressText}>
                      {[orderDetail.shipping.address, orderDetail.shipping.city, orderDetail.shipping.postcode, orderDetail.shipping.country]
                        .filter(Boolean)
                        .join(', ') || '-'}
                    </Text>
                  </>
                ) : null}
              </ScrollView>
            )}

            <View style={styles.modalActions}>
              <Pressable
                onPress={closeDetailsModal}
                style={({pressed}) => [styles.modalBtn, styles.modalBtnSecondary, styles.modalBtnFull, pressed && styles.btnPressed]}>
                <Text style={styles.modalBtnSecondaryText}>{t('Close')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  tabsRow: {
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFF5',
  },
  tabsScroll: {
    paddingHorizontal: wp(5),
  },
  tabItem: {
    marginRight: wp(6),
    alignItems: 'center',
    paddingTop: hp(1.2),
    paddingBottom: hp(1.2),
  },
  tabLabel: {
    fontSize: fp(1.3),
    color: '#6C6C7A',
    fontWeight: '500',
  },
  tabLabelActive: {
    color: '#3F2E93',
    fontWeight: '700',
  },
  tabUnderline: {
    height: 2,
    width: '100%',
    backgroundColor: '#3F2E93',
    borderRadius: 1,
    marginTop: hp(0.6),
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
  orderCard: {
    paddingVertical: hp(2),
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFF5',
  },
  lastCard: {
    borderBottomWidth: 0,
  },
  orderHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(0.8),
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderId: {
    flex: 1,
    fontSize: fp(1.5),
    fontWeight: '700',
    color: '#111118',
    marginRight: wp(2),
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
  orderTotal: {
    fontSize: fp(1.25),
    fontWeight: '700',
    color: '#111118',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: hp(0.3),
    marginBottom: hp(0.3),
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
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.3),
    borderRadius: wp(3),
    alignSelf: 'flex-start',
  },
  statusBadgeText: {
    fontSize: fp(1.05),
    fontWeight: '600',
  },
  outlineBtn: {
    borderWidth: 1,
    borderColor: '#3F2E93',
    borderRadius: wp(5),
    paddingVertical: hp(0.7),
    paddingHorizontal: wp(3),
    alignItems: 'center',
  },
  btnSpacing: {
    marginLeft: wp(2),
  },
  cancelBtn: {
    borderColor: '#DC2626',
  },
  cancelBtnText: {
    color: '#DC2626',
  },
  btnPressed: {
    opacity: 0.7,
  },
  btnDisabled: {
    opacity: 0.4,
  },
  outlineBtnText: {
    fontSize: fp(1.15),
    fontWeight: '600',
    color: '#3F2E93',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(17, 17, 24, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: wp(6),
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: wp(3),
    padding: wp(5),
  },
  modalTitle: {
    fontSize: fp(1.8),
    fontWeight: '700',
    color: '#111118',
    marginBottom: hp(1.5),
  },
  fieldLabel: {
    fontSize: fp(1.25),
    fontWeight: '800',
    color: '#111118',
    marginBottom: hp(0.7),
  },
  commentLabel: {
    marginTop: hp(1.6),
  },
  selectBox: {
    height: hp(5.6),
    backgroundColor: '#EEF2FF',
    borderRadius: wp(2.5),
    paddingHorizontal: wp(4),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectBoxDisabled: {
    opacity: 0.5,
  },
  selectText: {
    fontSize: fp(1.5),
    color: '#111118',
    fontWeight: '600',
    flex: 1,
  },
  selectPlaceholder: {
    color: '#A8A8B7',
    fontWeight: '400',
  },
  selectChevron: {
    fontSize: fp(1.4),
    color: '#6C6C7A',
    marginLeft: wp(2),
  },
  optionsList: {
    maxHeight: hp(24),
    backgroundColor: '#FFFFFF',
    borderRadius: wp(2.5),
    borderWidth: 1,
    borderColor: '#E6E8F0',
    marginTop: hp(0.5),
  },
  optionItem: {
    paddingVertical: hp(1.2),
    paddingHorizontal: wp(4),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F8',
  },
  optionItemPressed: {
    backgroundColor: '#F3F4F8',
  },
  optionText: {
    fontSize: fp(1.4),
    color: '#111118',
  },
  textarea: {
    backgroundColor: '#EEF2FF',
    borderRadius: wp(2.5),
    paddingHorizontal: wp(4),
    paddingTop: hp(1.5),
    paddingBottom: hp(1.5),
    fontSize: fp(1.4),
    color: '#111118',
    height: hp(12),
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: hp(2.5),
  },
  modalBtn: {
    borderRadius: wp(5),
    paddingVertical: hp(1),
    paddingHorizontal: wp(5),
    alignItems: 'center',
  },
  modalBtnSecondary: {
    borderWidth: 1,
    borderColor: '#E6E8F0',
    marginRight: wp(2),
  },
  modalBtnSecondaryText: {
    fontSize: fp(1.3),
    fontWeight: '600',
    color: '#6C6C7A',
  },
  modalBtnDanger: {
    backgroundColor: '#DC2626',
  },
  modalBtnDangerText: {
    fontSize: fp(1.3),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalBtnFull: {
    flex: 1,
    marginRight: 0,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: hp(1.2),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F8',
  },
  detailRowLast: {
    borderBottomWidth: 0,
  },
  detailLabel: {
    fontSize: fp(1.2),
    color: '#6C6C7A',
    fontWeight: '600',
  },
  detailValue: {
    flex: 1,
    fontSize: fp(1.3),
    color: '#111118',
    fontWeight: '600',
    textAlign: 'right',
    marginLeft: wp(3),
  },
  detailsScroll: {
    maxHeight: hp(55),
  },
  detailsSectionTitle: {
    fontSize: fp(1.3),
    fontWeight: '800',
    color: '#111118',
    marginTop: hp(1.6),
    marginBottom: hp(0.6),
  },
  detailItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: hp(1),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F8',
  },
  detailItemImage: {
    width: wp(13),
    height: wp(13),
    borderRadius: wp(2),
    backgroundColor: '#F3F4F8',
    marginRight: wp(3),
  },
  detailItemInfo: {
    flex: 1,
  },
  detailItemName: {
    fontSize: fp(1.25),
    fontWeight: '700',
    color: '#111118',
    marginBottom: hp(0.2),
  },
  detailItemMeta: {
    fontSize: fp(1.1),
    color: '#6C6C7A',
  },
  detailItemSubtotal: {
    fontSize: fp(1.25),
    fontWeight: '700',
    color: '#111118',
    marginLeft: wp(2),
  },
  detailAddressText: {
    fontSize: fp(1.25),
    color: '#111118',
    marginBottom: hp(0.3),
  },
});

const Order = withAuth(OrderComponent);

export default Order;
