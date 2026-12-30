import React from 'react';
import {Pressable, StyleSheet, Text} from 'react-native';
import {fp, hp, wp} from '../helpers/Dimensions';

const Button = ({title, onPress, style, textStyle, disabled}) => {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({pressed}) => [
        styles.container,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}>
      <Text style={[styles.title, textStyle]}>{title}</Text>
    </Pressable>
  );
};

export default Button;

const styles = StyleSheet.create({
  container: {
    height: hp(5.5),
    backgroundColor: '#3F2E93',
    borderRadius: wp(2.5),
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.9,
  },
  disabled: {
    opacity: 0.6,
  },
  title: {
    color: '#FFFFFF',
    fontSize: fp(2),
    fontWeight: '700',
  },
});
