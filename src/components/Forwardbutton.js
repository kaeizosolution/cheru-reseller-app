import React from 'react';
import {Image, Pressable, StyleSheet, View} from 'react-native';
import {fp, hp, wp} from '../helpers/Dimensions';
import {FORWARDARROWWHITE} from '../assets/Icon';

const Forwardbutton = ({
  onPress,
  style,
  iconStyle,
  width,
  height,
  backgroundColor = '#443297',
  tintColor,
  disabled,
}) => {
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
        {backgroundColor},
        sizeStyle,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}>
      <View style={styles.inner}>
        <Image
          source={FORWARDARROWWHITE}
          style={[styles.icon, tintColor ? {tintColor} : null, iconStyle]}
        />
      </View>
    </Pressable>
  );
};

export default Forwardbutton;

const styles = StyleSheet.create({
  container: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(3),
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.6,
  },
  icon: {
    width: fp(2.2),
    height: fp(2.2),
    resizeMode: 'contain',
  },
});
