import React from 'react';
import {ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import Header from './Header';
import ScreenWrapper from './ScreenWrapper';
import {fp, hp, wp} from '../helpers/Dimensions';
import {languageFlag} from '../helpers/Languages';

/**
 * Full-screen "Change Language" page listing the languages from ec_language.
 * Shared by the My screen and the auth screens (via LanguageSelector).
 */
const LanguageModal = ({visible, onClose, languages, loading, current, onSelect}) => {
  const {t} = useTranslation();

  return (
    <Modal visible={visible} transparent={false} animationType="slide" onRequestClose={onClose}>
      <ScreenWrapper topColor="#3F2E93" bottomColor="#FFFFFF" barStyle="light-content" backgroundColor="#FFFFFF">
        <Header title={t('Change Language')} onBack={onClose} />

        <View style={styles.container}>
          <Text style={styles.desc}>{t('Select Language Desc')}</Text>

          {loading && !languages.length ? <ActivityIndicator color="#3F2E93" style={styles.loader} /> : null}
          {!loading && !languages.length ? <Text style={styles.desc}>{t('No languages found')}</Text> : null}

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator
            persistentScrollbar>
            {languages.map(lang => {
              const active = current === lang.iso_code;
              return (
                <Pressable
                  key={lang.language_id}
                  onPress={() => onSelect(lang)}
                  style={({pressed}) => [styles.row, active && styles.rowActive, pressed && styles.pressed]}>
                  <View style={styles.left}>
                    <Text style={styles.flag}>{languageFlag(lang.iso_code)}</Text>
                    <Text style={[styles.text, active && styles.textActive]}>{lang.name}</Text>
                  </View>
                  {active ? <Text style={styles.checkIcon}>✓</Text> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </ScreenWrapper>
    </Modal>
  );
};

export default LanguageModal;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: wp(6),
    paddingTop: hp(2.5),
  },
  desc: {
    fontSize: fp(1.45),
    color: '#6C6C7A',
    fontWeight: '600',
    marginBottom: hp(2.5),
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: hp(4),
    paddingRight: wp(1),
  },
  loader: {
    marginTop: hp(3),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: hp(1.2),
    paddingHorizontal: wp(4),
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFF5',
    borderRadius: wp(2.5),
    marginBottom: hp(1.2),
    backgroundColor: '#FFFFFF',
  },
  rowActive: {
    backgroundColor: '#F3F4F8',
    borderColor: '#3F2E93',
    borderWidth: 1,
  },
  pressed: {
    opacity: 0.75,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: wp(4),
  },
  flag: {
    fontSize: fp(3.0),
  },
  text: {
    fontSize: fp(1.7),
    color: '#111118',
    fontWeight: '600',
  },
  textActive: {
    color: '#3F2E93',
    fontWeight: '800',
  },
  checkIcon: {
    fontSize: fp(1.9),
    fontWeight: '900',
    color: '#3F2E93',
  },
});
