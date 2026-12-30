import React from 'react';
import {StyleSheet, Text, TextInput, View} from 'react-native';
import {fp, hp, wp} from '../helpers/Dimensions';

const Textbox = ({
  label,
  placeholder,
  value,
  onChangeText,
  multiline,
  numberOfLines,
  style,
  inputStyle,
  right,
  ...rest
}) => {
  return (
    <View style={[styles.container, style]}>
      {!!label && <Text style={styles.label}>{label}</Text>}
      <View>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#A8A8B7"
          multiline={multiline}
          numberOfLines={numberOfLines}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[styles.input, multiline && styles.multiline, inputStyle, right && styles.inputWithRight]}
          {...rest}
        />
        {/* Optional element inside the field on the right, e.g. a show-password toggle */}
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
    </View>
  );
};

export default Textbox;

const styles = StyleSheet.create({
  container: {
    marginTop: hp(1.6),
  },
  label: {
    fontSize: fp(1.25),
    fontWeight: '800',
    color: '#111118',
    marginBottom: hp(0.7),
  },
  input: {
    height: hp(5.6),
    backgroundColor: '#EEF2FF',
    borderRadius: wp(2.5),
    paddingHorizontal: wp(4),
    fontSize: fp(1.5),
    color: '#111118',
    fontWeight: '600',
  },
  multiline: {
    height: hp(14),
    paddingTop: hp(1.5),
    paddingBottom: hp(1.5),
  },
  inputWithRight: {
    paddingRight: wp(12),
  },
  right: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: wp(3),
    justifyContent: 'center',
  },
});
