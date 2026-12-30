import React from 'react';
import {Pressable, StyleSheet, Text} from 'react-native';
import {fp, hp, wp} from '../helpers/Dimensions';

const PrimaryButton = ({title, onPress, style, textStyle, disabled}) => {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({pressed}) => [
        styles.btn,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}>
      <Text style={[styles.text, textStyle]}>{title}</Text>
    </Pressable>
  );
};

export default PrimaryButton;

const styles = StyleSheet.create({
  btn: {
    height: hp(5.3),
    borderRadius: wp(2.5),
    backgroundColor: '#F5C34B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: '#111118',
    fontSize: fp(1.5),
    fontWeight: '900',
  },
  pressed: {
    opacity: 0.92,
  },
  disabled: {
    opacity: 0.6,
  },
});
