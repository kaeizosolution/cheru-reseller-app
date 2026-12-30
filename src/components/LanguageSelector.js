import React, {useState} from 'react';
import {Pressable, StyleSheet, Text} from 'react-native';
import {useTranslation} from 'react-i18next';
import {fp, hp, wp} from '../helpers/Dimensions';
import {applyLanguage, fetchLanguages} from '../helpers/Languages';
import LanguageModal from './LanguageModal';

/**
 * Globe button that opens the same "Change Language" page as the My screen.
 * Usable before login (Login / Register / Forgot password).
 */
const LanguageSelector = ({style, onChange}) => {
  const {i18n} = useTranslation();
  const [visible, setVisible] = useState(false);
  const [languages, setLanguages] = useState([]);
  const [loading, setLoading] = useState(false);

  const current = String(i18n.language || 'en').toLowerCase();

  const open = async () => {
    setVisible(true);
    try {
      setLoading(true);
      const list = await fetchLanguages();
      if (list) {
        setLanguages(list);
      }
    } catch (e) {
    } finally {
      setLoading(false);
    }
  };

  const select = async lang => {
    try {
      await applyLanguage(lang.iso_code);
      onChange?.(lang);
    } catch (e) {}
    setVisible(false);
  };

  return (
    <>
      <Pressable
        onPress={open}
        hitSlop={10}
        style={({pressed}) => [styles.trigger, pressed && styles.pressed, style]}>
        <Text style={styles.triggerIcon}>🌐</Text>
        <Text style={styles.triggerText}>{current.toUpperCase()}</Text>
        <Text style={styles.triggerChevron}>▾</Text>
      </Pressable>

      <LanguageModal
        visible={visible}
        onClose={() => setVisible(false)}
        languages={languages}
        loading={loading}
        current={current}
        onSelect={select}
      />
    </>
  );
};

export default LanguageSelector;

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.7),
    borderRadius: wp(5),
    borderWidth: 1,
    borderColor: '#E3E3EC',
    backgroundColor: '#FFFFFF',
  },
  triggerIcon: {
    fontSize: fp(1.8),
  },
  triggerText: {
    marginLeft: wp(1.5),
    fontSize: fp(1.4),
    fontWeight: '700',
    color: '#3F2E93',
  },
  triggerChevron: {
    marginLeft: wp(1),
    fontSize: fp(1.2),
    color: '#6C6C7A',
  },
  pressed: {
    opacity: 0.75,
  },
});
