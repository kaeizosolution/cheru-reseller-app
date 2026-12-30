import React from 'react';
import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {fp, hp, wp} from '../helpers/Dimensions';
import {EARNINGSICON, ORDERSICON, PRODUCTSICON, HOMEBLACKICON} from '../assets/Icon';
import {useTranslation} from 'react-i18next';

const Footer = ({active = 'Dashboard', onPress}) => {
  const {t} = useTranslation();
  const items = [
    {key: 'Dashboard', label: t('Dashboard'), icon: HOMEBLACKICON},
    {key: 'Earning', label: t('Earning'), icon: EARNINGSICON},
    {key: 'Product', label: t('Product'), icon: PRODUCTSICON},
    {key: 'Order', label: t('Order'), icon: ORDERSICON},
  ];

  return (
    <View style={styles.container}>
      {items.map(item => {
        const isActive = active === item.key;
        return (
          <Pressable
            key={item.key}
            onPress={() => onPress?.(item.key)}
            style={({pressed}) => [
              styles.item,
              isActive && styles.itemActive,
              pressed && styles.pressed,
            ]}>
            <View style={styles.itemContent}>
              <Image
                source={item.icon}
                style={[styles.icon, isActive && styles.iconActive]}
              />
              <Text style={[styles.label, isActive && styles.labelActive]}>
                {item.label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
};

export default Footer;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E6E8F0',
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: '#E6E8F0',
  },
  itemContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(1.5),
  },
  itemActive: {
    backgroundColor: '#443297',
    borderRightWidth: 0,
  },
  pressed: {
    opacity: 0.75,
  },
  icon: {
    width: fp(2.8),
    height: fp(2.8),
    resizeMode: 'contain',
    tintColor: '#111118',
    marginBottom: hp(0.4),
  },
  iconActive: {
    tintColor: '#FFFFFF',
  },
  label: {
    fontSize: fp(1.2),
    color: '#111118',
    fontWeight: '500',
  },
  labelActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
