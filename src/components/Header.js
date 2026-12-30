import React from 'react';
import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {hp, wp, fp} from '../helpers/Dimensions';
import {BACKARROWWHITE, CARTWHITEICON, PROFILEPLACEHOLDER, LOGOSMALL} from '../assets/Icon';

const Header = ({title, onBack, showCart, showProfile, onCartPress, onProfilePress}) => {
  return (
    <View style={styles.container}>
      {showCart ? (
        <Pressable
          onPress={onCartPress}
          style={({pressed}) => [styles.iconBtn, pressed && styles.pressed]}
          hitSlop={10}>
          <Image source={LOGOSMALL} style={styles.logoSmall} />
        </Pressable>
      ) : (
        <Pressable
          onPress={onBack}
          style={({pressed}) => [styles.backBtn, pressed && styles.pressed]}
          hitSlop={10}>
          <Image source={BACKARROWWHITE} style={styles.backIcon} />
        </Pressable>
      )}
      <Text style={styles.title}>{title}</Text>
      {showProfile ? (
        <Pressable
          onPress={onProfilePress}
          style={({pressed}) => [styles.profileBtn, pressed && styles.pressed]}
          hitSlop={10}>
          <Image source={PROFILEPLACEHOLDER} style={styles.profileImage} />
        </Pressable>
      ) : (
        <View style={styles.rightSpace} />
      )}
    </View>
  );
};

export default Header;

const styles = StyleSheet.create({
  container: {
    height: hp(7),
    backgroundColor: '#3F2E93',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(4),
  },
  backBtn: {
    width: wp(10),
    height: hp(5),
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  iconBtn: {
    width: wp(10),
    height: hp(5),
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  profileBtn: {
    width: wp(10),
    height: hp(5),
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  backIcon: {
    width: wp(5),
    height: wp(5),
    resizeMode: 'contain',
    tintColor: '#FFFFFF',
  },
  icon: {
    width: wp(6),
    height: wp(6),
    resizeMode: 'contain',
    tintColor: '#FFFFFF',
  },
  logoSmall: {
    width: wp(10),
    height: wp(10),
    resizeMode: 'contain',
  },
  profileImage: {
    width: wp(8),
    height: wp(8),
    borderRadius: wp(4),
    resizeMode: 'cover',
  },
  title: {
    flex: 1,
    textAlign: 'left',
    color: '#FFFFFF',
    fontSize: fp(2.2),
    fontWeight: '700',
    marginLeft: wp(2),
  },
  rightSpace: {
    width: wp(10),
  },
});
