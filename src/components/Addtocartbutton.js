import React from 'react';
import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {fp, hp, wp} from '../helpers/Dimensions';
import {useTranslation} from 'react-i18next';

const CART_ICON = require('../assets/images/cart-black-icon.png');

const Addtocartbutton = ({
  title,
  onPress,
  style,
  textStyle,
  iconStyle,
  width,
  height,
  disabled,
}) => {
  const {t} = useTranslation();
  const sizeStyle = {
    ...(width != null ? {width} : null),
    ...(height != null ? {height} : null),
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({pressed}) => [
        styles.container,
        sizeStyle,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}>
      <View style={styles.inner}>
        <Image source={CART_ICON} style={[styles.icon, iconStyle]} />
        <Text style={[styles.title, textStyle]} numberOfLines={1}>
          {title ?? t('Add to Cart')}
        </Text>
      </View>
    </Pressable>
  );
};

export default Addtocartbutton;

const styles = StyleSheet.create({
  container: {
    height: hp(4.8),
    paddingHorizontal: wp(4),
    backgroundColor: '#F5C34B',
    borderRadius: wp(2.5),
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: fp(2),
    height: fp(2),
    resizeMode: 'contain',
    marginRight: wp(2),
  },
  pressed: {
    opacity: 0.9,
  },
  disabled: {
    opacity: 0.6,
  },
  title: {
    color: '#000000',
    fontSize: fp(1.5),
    fontWeight: '700',
  },
});
