import React, {useEffect, useState} from 'react';
import {Alert, Image, Platform, ScrollView, StyleSheet, Text, ToastAndroid, View} from 'react-native';
import Header from '../../components/Header';
import ScreenWrapper from '../../components/ScreenWrapper';
import {fp, hp, wp} from '../../helpers/Dimensions';
import {APIURL} from '../../helpers/Constants';
import {getAccessToken, withAuth} from '../../helpers/Auth';
import {useTranslation} from 'react-i18next';
import '../../i18n';

const ReviewsComponent = ({navigation}) => {
  const {t} = useTranslation();
  const onBack = () => {
    if (navigation?.goBack) {
      navigation.goBack();
    }
  };

  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);

  const showToast = msg => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    } else {
      Alert.alert(msg);
    }
  };

  const loadReviews = async () => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${APIURL}/api/v1/vendor/Vendor/reviews`, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      console.log('Reviews API Status:', res.status);
      console.log('Reviews API OK:', res.ok);

      const responseText = await res.text();
      console.log('Reviews API Raw Response:', responseText);

      let json;
      try {
        json = JSON.parse(responseText);
      } catch (e) {
        console.log('Failed to parse JSON:', e);
        showToast(t('Invalid API response format'));
        return;
      }
      
      console.log('Reviews API Parsed JSON:', json);
      
      const ok = res.ok && json && (json.status === 1 || json.status === true || json.success === true || json.status === 'success');

      if (!ok) {
        const msg = (json && (json.message || json.error)) || t('Failed to load reviews (Status: {{status}})', {status: res.status});
        showToast(msg);
        console.log('Reviews API Error:', json);
        return;
      }

      const reviewsData = json?.data || json?.reviews || json || [];
      setReviews(Array.isArray(reviewsData) ? reviewsData : []);
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const renderStars = rating => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;

    for (let i = 0; i < fullStars; i++) {
      stars.push(<Text key={i} style={styles.star}>★</Text>);
    }
    if (hasHalfStar) {
      stars.push(<Text key="half" style={styles.star}>½</Text>);
    }
    for (let i = stars.length; i < 5; i++) {
      stars.push(<Text key={i} style={styles.starEmpty}>★</Text>);
    }
    return <View style={styles.starContainer}>{stars}</View>;
  };

  const getStatusColor = status => {
    const statusNum = Number(status);
    switch (statusNum) {
      case 1:
        return '#059669';
      case 0:
        return '#F59E0B';
      case 2:
        return '#DC2626';
      default:
        return '#6C6C7A';
    }
  };

  const getStatusText = status => {
    const statusNum = Number(status);
    switch (statusNum) {
      case 1:
        return t('Approved');
      case 0:
        return t('Pending');
      case 2:
        return t('Rejected');
      default:
        return t('Unknown');
    }
  };

  return (
    <ScreenWrapper
      topColor="#3F2E93"
      bottomColor="#FFFFFF"
      barStyle="light-content"
      backgroundColor="#FFFFFF">
      <Header title={t('Reviews')} onBack={onBack} />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.center}>
            <Text style={styles.loadingText}>{t('Loading...')}</Text>
          </View>
        ) : reviews.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.emptyText}>{t('No reviews found')}</Text>
          </View>
        ) : (
          reviews.map((review, index) => (
            <View key={index} style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <View style={styles.leftHeader}>
                  {renderStars(review.rating || 0)}
                </View>
                <View style={[styles.statusBadge, {backgroundColor: getStatusColor(review.status)}]}>
                  <Text style={styles.statusBadgeText}>
                    {getStatusText(review.status)}
                  </Text>
                </View>
              </View>
              <Text style={styles.reviewerInfo}>
                {t('Reviewed by {{name}} - {{date}}', {name: review.customer_name || t('Customer'), date: review.date_created || ''})}
              </Text>
              <Text style={styles.productName}>{review.product_name || t('Product')}</Text>
              <Text style={styles.reviewTitle}>{review.title || t('Review')}</Text>
              <Text style={styles.reviewText}>{review.review || ''}</Text>
            </View>
          ))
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
  reviewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: wp(3),
    padding: wp(4),
    marginBottom: hp(1.5),
    borderWidth: 1,
    borderColor: '#E6E8F0',
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(1),
  },
  leftHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  starContainer: {
    flexDirection: 'row',
  },
  star: {
    fontSize: fp(2),
    color: '#F59E0B',
    marginRight: wp(0.5),
  },
  starEmpty: {
    fontSize: fp(2),
    color: '#E6E8F0',
    marginRight: wp(0.5),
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
  reviewerInfo: {
    fontSize: fp(1.2),
    color: '#6C6C7A',
    marginBottom: hp(0.5),
  },
  productName: {
    fontSize: fp(1.4),
    fontWeight: '700',
    color: '#111118',
    marginBottom: hp(0.3),
  },
  reviewTitle: {
    fontSize: fp(1.3),
    fontWeight: '600',
    color: '#111118',
    marginBottom: hp(0.5),
  },
  reviewText: {
    fontSize: fp(1.2),
    color: '#6C6C7A',
    lineHeight: hp(2.2),
  },
});

const Reviews = withAuth(ReviewsComponent);

export default Reviews;