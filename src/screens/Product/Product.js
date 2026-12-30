import React, {useCallback, useState} from 'react';
import {ScrollView, StyleSheet, Text, View, Pressable, Alert, Image, Platform, ToastAndroid} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import ScreenWrapper from '../../components/ScreenWrapper';
import {fp, hp, wp} from '../../helpers/Dimensions';
import {APIURL} from '../../helpers/Constants';
import {getAccessToken, withAuth} from '../../helpers/Auth';
import {useTranslation} from 'react-i18next';
import '../../i18n';

const STATUS_LABELS = {
  '1': 'Published',
  '0': 'Draft',
};

const STATUS_STYLES = {
  Published: {bg: '#D1FAE5', text: '#059669'},
  Draft: {bg: '#FEF3C7', text: '#F59E0B'},
  'Out of Stock': {bg: '#FEE2E2', text: '#DC2626'},
};

// Labels stay in English here (they key STATUS_STYLES); translate them when rendering
const getProductTypeLabel = product => (product.product_type === 'variable' ? 'Variable' : 'Simple');

const getStatusInfo = product => {
  if (Number(product.stock) <= 0) {
    return {label: 'Out of Stock', style: STATUS_STYLES['Out of Stock']};
  }
  const label = STATUS_LABELS[String(product.status)] || 'Draft';
  return {label, style: STATUS_STYLES[label] || {bg: '#F3F4F8', text: '#6C6C7A'}};
};

const ProductComponent = ({navigation}) => {
  const {t} = useTranslation();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const showToast = msg => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    } else {
      Alert.alert(msg);
    }
  };

  const loadProducts = async (pageToLoad = 1, append = false) => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    try {
      append ? setLoadingMore(true) : setLoading(true);
      const res = await fetch(`${APIURL}/api/v1/vendor/products?page=${pageToLoad}`, {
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
        const msg = (json && (json.message || json.error)) || t('Failed to load products (Status: {{status}})', {status: res.status});
        showToast(msg);
        return;
      }

      const newProducts = Array.isArray(json?.data?.products) ? json.data.products : [];
      setProducts(prev => (append ? [...prev, ...newProducts] : newProducts));
      setPage(json?.data?.pagination?.page || pageToLoad);
      setTotalPages(json?.data?.pagination?.total_pages || 1);
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadProducts(1, false);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const handleLoadMore = () => {
    if (loadingMore || page >= totalPages) {
      return;
    }
    loadProducts(page + 1, true);
  };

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

  const handleAddProduct = () => {
    navigation.navigate('Simpleproduct');
  };

  const handleEditProduct = product => {
    if (product.product_type === 'variable') {
      navigation.navigate('Variableproduct', {productId: product.id});
    } else {
      navigation.navigate('Simpleproduct', {productId: product.id});
    }
  };

  return (
    <ScreenWrapper
      topColor="#3F2E93"
      bottomColor="#FFFFFF"
      barStyle="light-content"
      backgroundColor="#FFFFFF">
      <Header
        title={t('Product')}
        showCart
        showProfile
        onCartPress={handleCartPress}
        onProfilePress={handleProfilePress}
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.subtitle}>
          {t('Manage your product catalog, stock and listings in one place.')}
        </Text>

        <Pressable
          onPress={handleAddProduct}
          style={({pressed}) => [styles.addBtn, pressed && styles.btnPressed]}>
          <Text style={styles.addBtnText}>{t('+ Add Product')}</Text>
        </Pressable>

        {loading ? (
          <View style={styles.center}>
            <Text style={styles.loadingText}>{t('Loading...')}</Text>
          </View>
        ) : products.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.emptyText}>{t('No products found')}</Text>
          </View>
        ) : (
          <>
            {products.map((product, index) => {
              const statusInfo = getStatusInfo(product);
              return (
                <View
                  key={product.id || index}
                  style={[styles.productCard, index === products.length - 1 && styles.lastCard]}>
                  <View style={styles.productRow}>
                    {product.image ? (
                      <Image source={{uri: product.image}} style={styles.productImage} />
                    ) : (
                      <View style={[styles.productImage, styles.productImagePlaceholder]} />
                    )}
                    <View style={styles.productInfo}>
                      <Text style={styles.productTitle} numberOfLines={2}>
                        {product.name || '-'}
                      </Text>
                      <Text style={styles.productMeta}>
                        {t('SKU: ')}<Text style={styles.productMetaBold}>{product.sku || '-'}</Text>  |  {t('Stock: ')}
                        <Text style={styles.productMetaBold}>{product.stock ?? '-'}</Text>
                      </Text>
                      <Text style={styles.productMeta}>
                        {t('Type: ')}<Text style={styles.productMetaBold}>{t(getProductTypeLabel(product))}</Text>
                      </Text>
                      <Text style={styles.productMeta}>
                        {t('Added on ')}<Text style={styles.productMetaBold}>{(product.date_added || '-').split(' ')[0]}</Text>
                      </Text>
                      <View style={styles.statusRow}>
                        <Text style={styles.statusLabel}>{t('Status ')}</Text>
                        <View style={[styles.statusBadge, {backgroundColor: statusInfo.style.bg}]}>
                          <Text style={[styles.statusBadgeText, {color: statusInfo.style.text}]}>
                            {t(statusInfo.label)}
                          </Text>
                        </View>
                      </View>
                    </View>
                    <View style={styles.actionButtons}>
                      <Pressable
                        onPress={() => handleEditProduct(product)}
                        style={({pressed}) => [styles.outlineBtn, pressed && styles.btnPressed]}>
                        <Text style={styles.outlineBtnText}>{t('Edit Product')}</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}

            {page < totalPages && (
              <Pressable
                disabled={loadingMore}
                onPress={handleLoadMore}
                style={({pressed}) => [styles.loadMoreBtn, pressed && styles.btnPressed]}>
                <Text style={styles.loadMoreText}>{loadingMore ? t('Loading...') : t('Load More')}</Text>
              </Pressable>
            )}
          </>
        )}
      </ScrollView>
      <Footer active="Product" onPress={handleFooterPress} />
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
  addBtn: {
    backgroundColor: '#3F2E93',
    borderRadius: wp(5),
    paddingVertical: hp(1.3),
    alignItems: 'center',
    marginBottom: hp(2.5),
  },
  addBtnText: {
    fontSize: fp(1.4),
    fontWeight: '700',
    color: '#FFFFFF',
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
  productCard: {
    paddingVertical: hp(2),
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFF5',
  },
  lastCard: {
    borderBottomWidth: 0,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  productImage: {
    width: wp(16),
    height: wp(16),
    borderRadius: wp(2),
    marginRight: wp(3),
  },
  productImagePlaceholder: {
    backgroundColor: '#F3F4F8',
  },
  productInfo: {
    flex: 1,
  },
  productTitle: {
    fontSize: fp(1.5),
    fontWeight: '700',
    color: '#111118',
    marginBottom: hp(0.5),
  },
  productMeta: {
    fontSize: fp(1.2),
    color: '#6C6C7A',
    marginBottom: hp(0.3),
  },
  productMetaBold: {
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
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.3),
    borderRadius: wp(3),
    alignSelf: 'flex-start',
  },
  statusBadgeText: {
    fontSize: fp(1.05),
    fontWeight: '600',
  },
  actionButtons: {
    marginLeft: wp(3),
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
  loadMoreBtn: {
    borderWidth: 1,
    borderColor: '#3F2E93',
    borderRadius: wp(5),
    paddingVertical: hp(1.2),
    alignItems: 'center',
    marginTop: hp(2),
  },
  loadMoreText: {
    fontSize: fp(1.3),
    fontWeight: '700',
    color: '#3F2E93',
  },
});

const Product = withAuth(ProductComponent);

export default Product;
