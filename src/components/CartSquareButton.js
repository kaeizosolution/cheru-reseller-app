import React from 'react';
import {Image, StyleSheet, TouchableOpacity} from 'react-native';
import {fp, hp, wp} from '../helpers/Dimensions';

const CART_ICON = require('../assets/images/cart-black-icon.png');

const CartSquareButton = ({
  disabled,
  onPress,
  onPressIn,
  style,
  iconStyle,
  hitSlop,
}) => {
  return (
    <TouchableOpacity
      disabled={disabled}
      onPressIn={onPressIn}
      onPress={onPress}
      hitSlop={hitSlop ?? {top: 12, bottom: 12, left: 12, right: 12}}
      cancelable={false}
      activeOpacity={0.9}
      style={[styles.btn, disabled && styles.disabled, style]}>
      <Image source={CART_ICON} style={[styles.icon, iconStyle]} />
    </TouchableOpacity>
  );
};

export default CartSquareButton;

const styles = StyleSheet.create({
  btn: {
    width: wp(8.5),
    height: wp(8.5),
    borderRadius: wp(2),
    backgroundColor: '#F5C34B',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    elevation: 10,
  },
  pressed: {
    opacity: 0.9,
  },
  disabled: {
    opacity: 0.6,
  },
  icon: {
    width: fp(2.2),
    height: fp(2.2),
    resizeMode: 'contain',
    tintColor: '#111118',
  },
});
