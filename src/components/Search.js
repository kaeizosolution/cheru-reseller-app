import React from 'react';
import {Image, Pressable, StyleSheet, TextInput, View} from 'react-native';
import {fp, hp, wp} from '../helpers/Dimensions';
import {SEARCHBLACKICON} from '../assets/Icon';

const Search = ({
  value,
  onChangeText,
  placeholder,
  onSearch,
  style,
  inputStyle,
  editable = true,
  ...rest
}) => {
  const handleSearch = () => {
    onSearch?.(value);
  };

  return (
    <View style={[styles.container, style]}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#A8A8B7"
        style={[styles.input, inputStyle]}
        editable={editable}
        autoCapitalize="none"
        returnKeyType="search"
        onSubmitEditing={handleSearch}
        {...rest}
      />

      <Pressable
        hitSlop={10}
        onPress={handleSearch}
        style={({pressed}) => [styles.searchBtn, pressed && styles.pressed]}>
        <Image source={SEARCHBLACKICON} style={styles.searchIcon} />
      </Pressable>
    </View>
  );
};

export default Search;

const styles = StyleSheet.create({
  container: {
    height: hp(5.5),
    backgroundColor: '#FFFFFF',
    borderRadius: wp(2.5),
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E6E8F0',
  },
  input: {
    flex: 1,
    fontSize: fp(1.7),
    color: '#1D1D2A',
    paddingVertical: 0,
    paddingHorizontal: wp(4),
  },
  pressed: {
    opacity: 0.7,
  },
  searchBtn: {
    width: wp(14),
    height: '100%',
    backgroundColor: '#F5C34B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchIcon: {
    width: fp(2.3),
    height: fp(2.3),
    resizeMode: 'contain',
    tintColor: '#000000',
  },
});
