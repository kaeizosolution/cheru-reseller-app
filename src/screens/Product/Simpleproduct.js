import React, {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, Text, View, Pressable, Image, Alert, Platform, ToastAndroid, TextInput} from 'react-native';
import {launchImageLibrary} from 'react-native-image-picker';
import Header from '../../components/Header';
import ScreenWrapper from '../../components/ScreenWrapper';
import Textbox from '../../components/Textbox';
import {fp, hp, wp} from '../../helpers/Dimensions';
import {APIURL} from '../../helpers/Constants';
import {getAccessToken, withAuth} from '../../helpers/Auth';
import {useTranslation} from 'react-i18next';
import '../../i18n';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];
const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png'];
const MAX_MEDIA = 5;

const Stepper = ({value, onChange}) => (
  <View style={styles.stepper}>
    <Pressable
      onPress={() => onChange(Math.max(0, value - 1))}
      style={({pressed}) => [styles.stepperBtn, pressed && styles.stepperBtnPressed]}>
      <Text style={styles.stepperBtnText}>−</Text>
    </Pressable>
    <Text style={styles.stepperValue}>{value}</Text>
    <Pressable
      onPress={() => onChange(value + 1)}
      style={({pressed}) => [styles.stepperBtn, pressed && styles.stepperBtnPressed]}>
      <Text style={styles.stepperBtnText}>+</Text>
    </Pressable>
  </View>
);

const Dropdown = ({label, placeholder, value, options, onSelect, disabled, loading}) => {
  const {t} = useTranslation();
  const [open, setOpen] = useState(false);
  const isDisabled = disabled || loading;
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Pressable
        onPress={() => !isDisabled && setOpen(o => !o)}
        style={[styles.selectBox, isDisabled && styles.selectBoxDisabled]}>
        <Text style={[styles.selectText, !value && styles.selectPlaceholder]} numberOfLines={1}>
          {loading ? 'Loading...' : value || placeholder}
        </Text>
        <Text style={styles.selectChevron}>{open ? '▴' : '▾'}</Text>
      </Pressable>
      {open && !isDisabled && (
        <View style={styles.optionsList}>
          {options.length === 0 ? (
            <View style={styles.optionItem}>
              <Text style={styles.optionText}>{t('No options available')}</Text>
            </View>
          ) : (
            options.map(opt => (
              <Pressable
                key={opt.id}
                onPress={() => {
                  onSelect(opt);
                  setOpen(false);
                }}
                style={({pressed}) => [styles.optionItem, pressed && styles.optionItemPressed]}>
                <Text style={styles.optionText}>{opt.name}</Text>
              </Pressable>
            ))
          )}
        </View>
      )}
    </View>
  );
};

const SimpleproductComponent = ({navigation, route}) => {
  const {t} = useTranslation();
  const productId = route?.params?.productId;
  const isEditMode = !!productId;

  const onBack = () => {
    if (navigation?.goBack) {
      navigation.goBack();
    }
  };

  const [productName, setProductName] = useState('');
  const [sku, setSku] = useState('');
  const [inventory, setInventory] = useState('');
  const [description, setDescription] = useState('');
  const [media, setMedia] = useState([]);
  const [tiers, setTiers] = useState([{id: 1, minQty: 0, maxQty: 0, price: ''}]);

  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [subSubCategories, setSubSubCategories] = useState([]);
  const [brands, setBrands] = useState([]);

  const [category, setCategory] = useState(null);
  const [subCategory, setSubCategory] = useState(null);
  const [subSubCategory, setSubSubCategory] = useState(null);
  const [brand, setBrand] = useState(null);

  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [subCategoriesLoading, setSubCategoriesLoading] = useState(false);
  const [subSubCategoriesLoading, setSubSubCategoriesLoading] = useState(false);
  const [brandsLoading, setBrandsLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [productLoading, setProductLoading] = useState(false);
  const [existingImages, setExistingImages] = useState([]);

  const showToast = msg => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    } else {
      Alert.alert(msg);
    }
  };

  const normalizeOption = raw => ({
    id: raw.id ?? raw.brand_id,
    name: raw.name,
  });

  const fetchCategories = async (parentId, setOptions, setLoading) => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    try {
      setLoading(true);
      const body = new FormData();
      body.append('parent_id', parentId);

      const res = await fetch(`${APIURL}/api/v1/vendor/products/categories`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body,
      });

      const responseText = await res.text();
      let json;
      try {
        json = JSON.parse(responseText);
      } catch (e) {
        showToast(t('Invalid API response format'));
        return;
      }

      const ok = res.ok && json && (json.status === 1 || json.status === true || json.success === true);

      if (!ok) {
        const msg = (json && (json.message || json.error)) || t('Failed to load categories');
        showToast(msg);
        return [];
      }

      const list = (json?.data?.categories || []).map(normalizeOption);
      setOptions(list);
      return list;
    } catch (e) {
      showToast(t('Network error. Please try again'));
      return [];
    } finally {
      setLoading(false);
    }
  };

  const fetchBrands = async categoryId => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    try {
      setBrandsLoading(true);
      const body = new FormData();
      body.append('category_id', categoryId);

      const res = await fetch(`${APIURL}/api/v1/vendor/products/brands`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body,
      });

      const responseText = await res.text();
      let json;
      try {
        json = JSON.parse(responseText);
      } catch (e) {
        showToast(t('Invalid API response format'));
        return;
      }

      const ok = res.ok && json && (json.status === 1 || json.status === true || json.success === true);

      if (!ok) {
        const msg = (json && (json.message || json.error)) || t('Failed to load brands');
        showToast(msg);
        return;
      }

      setBrands((json?.data?.brands || []).map(normalizeOption));
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setBrandsLoading(false);
    }
  };

  const fetchProductDetail = async (id, topCategories) => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    try {
      setProductLoading(true);
      const body = new FormData();
      body.append('product_id', id);

      const res = await fetch(`${APIURL}/api/v1/vendor/products/get_details`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body,
      });

      const responseText = await res.text();
      let json;
      try {
        json = JSON.parse(responseText);
      } catch (e) {
        showToast(t('Invalid API response format'));
        return;
      }

      const ok = res.ok && json && (json.status === 1 || json.status === true || json.success === true);

      if (!ok) {
        const msg = (json && (json.message || json.error)) || t('Failed to load product details');
        showToast(msg);
        return;
      }

      const data = json?.data;
      if (!data) {
        return;
      }

      setProductName(data.product_name || '');
      setSku(data.sku || '');
      setInventory(data.stock != null ? String(data.stock) : '');
      setDescription(data.description || '');
      setExistingImages(Array.isArray(data.images) ? data.images : []);

      if (Array.isArray(data.price_tiers) && data.price_tiers.length > 0) {
        setTiers(
          data.price_tiers.map(tier => ({
            id: tier.price_id,
            minQty: tier.min_qty ?? 0,
            maxQty: tier.max_qty ?? 0,
            price: String(tier.price_base ?? tier.price ?? ''),
          })),
        );
      }

      if (data.brand_id) {
        setBrand({id: data.brand_id, name: data.brand_name || ''});
      }

      if (data.category_id) {
        const catName = (topCategories || []).find(c => c.id === data.category_id)?.name || '';
        setCategory({id: data.category_id, name: catName});

        const subList = await fetchCategories(data.category_id, setSubCategories, setSubCategoriesLoading);
        fetchBrands(data.category_id);

        if (data.sub_category_id) {
          const subName = (subList || []).find(c => c.id === data.sub_category_id)?.name || '';
          setSubCategory({id: data.sub_category_id, name: subName});

          const subSubList = await fetchCategories(data.sub_category_id, setSubSubCategories, setSubSubCategoriesLoading);

          if (data.sub_sub_category_id) {
            const subSubName = (subSubList || []).find(c => c.id === data.sub_sub_category_id)?.name || '';
            setSubSubCategory({id: data.sub_sub_category_id, name: subSubName});
          }
        }
      }
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setProductLoading(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      const topCategories = await fetchCategories(0, setCategories, setCategoriesLoading);
      if (productId) {
        fetchProductDetail(productId, topCategories);
      }
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectCategory = opt => {
    setCategory(opt);
    setSubCategory(null);
    setSubSubCategory(null);
    setSubCategories([]);
    setSubSubCategories([]);
    setBrand(null);
    setBrands([]);
    fetchCategories(opt.id, setSubCategories, setSubCategoriesLoading);
    fetchBrands(opt.id);
  };

  const handleSelectSubCategory = opt => {
    setSubCategory(opt);
    setSubSubCategory(null);
    setSubSubCategories([]);
    fetchCategories(opt.id, setSubSubCategories, setSubSubCategoriesLoading);
  };

  const handleTabPress = tab => {
    if (tab === 'variable') {
      navigation.navigate('Variableproduct');
    }
  };

  const pickMedia = async () => {
    if (media.length >= MAX_MEDIA) {
      showToast(t('You can upload a maximum of {{count}} images', {count: MAX_MEDIA}));
      return;
    }

    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: MAX_MEDIA - media.length,
      });

      if (result.didCancel) {
        return;
      }

      if (result.errorCode) {
        showToast(t('Failed to pick image'));
        return;
      }

      const assets = result.assets || [];
      const valid = [];
      let rejected = false;

      assets.forEach(asset => {
        const ext = String(asset.fileName || asset.uri || '').split('.').pop().toLowerCase();
        const typeOk = asset.type
          ? ALLOWED_IMAGE_TYPES.includes(asset.type.toLowerCase())
          : ALLOWED_EXTENSIONS.includes(ext);
        if (typeOk) {
          valid.push(asset);
        } else {
          rejected = true;
        }
      });

      if (rejected) {
        showToast(t('Only JPG, JPEG and PNG images are allowed'));
      }

      if (valid.length > 0) {
        setMedia(prev => [...prev, ...valid].slice(0, MAX_MEDIA));
      }
    } catch (e) {
      showToast(t('Failed to pick image'));
    }
  };

  const removeMedia = uri => {
    setMedia(prev => prev.filter(m => m.uri !== uri));
  };

  const addTier = () => {
    setTiers(prev => [...prev, {id: Date.now(), minQty: 0, maxQty: 0, price: ''}]);
  };

  const removeTier = id => {
    setTiers(prev => prev.filter(tier => tier.id !== id));
  };

  const updateTier = (id, field, value) => {
    setTiers(prev => prev.map(tier => (tier.id === id ? {...tier, [field]: value} : tier)));
  };

  const handlePublish = async () => {
    if (!productName.trim()) {
      showToast(t('Please enter a product name'));
      return;
    }

    const catId = subSubCategory?.id ?? subCategory?.id ?? category?.id;
    if (!catId) {
      showToast(t('Please select a category'));
      return;
    }

    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    try {
      setPublishing(true);
      const body = new FormData();
      body.append('product_type', 'simple');
      body.append('product_name', productName);
      body.append('cat', catId);
      body.append('description', description);
      body.append('sku', sku);
      body.append('stock', inventory);
      if (brand?.id) {
        body.append('brand_id', brand.id);
      }
      if (isEditMode) {
        body.append('product_id', productId);
      }

      tiers.forEach(tier => {
        body.append('simple_min_qty[]', tier.minQty);
        body.append('simple_max_qty[]', tier.maxQty);
        body.append('simple_price[]', tier.price);
      });

      media.forEach((asset, idx) => {
        body.append(isEditMode ? 'variation_images[0][]' : 'variation_images', {
          uri: asset.uri,
          type: asset.type || 'image/jpeg',
          name: asset.fileName || `image_${idx}.jpg`,
        });
      });

      const res = await fetch(`${APIURL}/api/v1/vendor/products/${isEditMode ? 'update' : 'add'}`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body,
      });

      const responseText = await res.text();
      let json;
      try {
        json = JSON.parse(responseText);
      } catch (e) {
        showToast(t('Invalid API response format'));
        return;
      }

      const ok = res.ok && json && (json.status === 1 || json.status === true || json.success === true);

      if (!ok) {
        const msg = (json && (json.message || json.error)) || (isEditMode ? t('Failed to update product') : t('Failed to add product'));
        showToast(msg);
        return;
      }

      showToast(json.message || `Product ${isEditMode ? 'updated' : 'added'}`);
      navigation?.navigate?.('Product');
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setPublishing(false);
    }
  };

  return (
    <ScreenWrapper
      topColor="#3F2E93"
      bottomColor="#FFFFFF"
      barStyle="light-content"
      backgroundColor="#FFFFFF">
      <Header title={isEditMode ? t('Edit Product') : t('Add Product')} onBack={onBack} />

      <View style={styles.tabsRow}>
        <Pressable style={styles.tabItem}>
          <Text style={[styles.tabLabel, styles.tabLabelActive]}>{t('Simple Product')}</Text>
          <View style={styles.tabUnderline} />
        </Pressable>
        <Pressable style={styles.tabItem} onPress={() => handleTabPress('variable')}>
          <Text style={styles.tabLabel}>{t('Variable Product')}</Text>
        </Pressable>
      </View>

      {productLoading ? (
        <View style={styles.center}>
          <Text style={styles.loadingText}>{t('Loading product...')}</Text>
        </View>
      ) : (
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>{t('Basic Information')}</Text>

        <Textbox label={t('Product Name')} placeholder={t('Product Name')} value={productName} onChangeText={setProductName} />

        <Textbox label={t('Product SKU')} placeholder={t('Product SKU')} value={sku} onChangeText={setSku} />

        <Textbox
          label={t('Inventory')}
          placeholder={t('Inventory')}
          value={inventory}
          onChangeText={text => setInventory(text.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
        />

        <Dropdown
          label={t('Category')}
          placeholder={t('Select Category')}
          value={category?.name}
          options={categories}
          onSelect={handleSelectCategory}
          loading={categoriesLoading}
        />
        <Dropdown
          label={t('Sub-Category')}
          placeholder={category ? t('Select Sub-Category') : t('Select Category first')}
          value={subCategory?.name}
          options={subCategories}
          onSelect={handleSelectSubCategory}
          disabled={!category}
          loading={subCategoriesLoading}
        />
        <Dropdown
          label={t('Sub-Sub-Category')}
          placeholder={subCategory ? t('Select Sub-Sub-Category') : t('Select Sub-Category first')}
          value={subSubCategory?.name}
          options={subSubCategories}
          onSelect={setSubSubCategory}
          disabled={!subCategory}
          loading={subSubCategoriesLoading}
        />
        <Dropdown
          label={t('Brand')}
          placeholder={category ? t('Select Brand') : t('Select Category first')}
          value={brand?.name}
          options={brands}
          onSelect={setBrand}
          disabled={!category}
          loading={brandsLoading}
        />

        <Textbox
          label={t('Description')}
          placeholder={t('Description')}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
        />

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>{t('Simple Product Pricing & Media')}</Text>

        {existingImages.length > 0 && (
          <>
            <Text style={styles.fieldLabel}>{t('Current Images')}</Text>
            <View style={styles.thumbnailRow}>
              {existingImages.map((img, idx) => (
                <View key={img.id || idx} style={styles.thumbnailWrap}>
                  <Image source={{uri: img.url}} style={styles.thumbnail} />
                </View>
              ))}
            </View>
          </>
        )}

        <Text style={styles.fieldLabel}>{t('Upload Media (Max {{count}})', {count: MAX_MEDIA})}</Text>
        <Pressable onPress={pickMedia} style={styles.uploadBox}>
          <Text style={styles.uploadText}>
            {media.length === 0
              ? t('No files selected')
              : media.length === 1
              ? t('1 file selected')
              : t('{{count}} files selected', {count: media.length})}
          </Text>
          <Text style={styles.uploadIcon}>⬆</Text>
        </Pressable>

        {media.length > 0 && (
          <View style={styles.thumbnailRow}>
            {media.map((item, idx) => (
              <View key={item.uri || idx} style={styles.thumbnailWrap}>
                <Image source={{uri: item.uri}} style={styles.thumbnail} />
                <Pressable onPress={() => removeMedia(item.uri)} style={styles.thumbnailRemove}>
                  <Text style={styles.thumbnailRemoveText}>✕</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        <Text style={[styles.fieldLabel, styles.tiersTitle]}>{t('Simple Bulk Pricing Tiers')}</Text>

        <View style={styles.tierLabelsRow}>
          <Text style={styles.tierColLabel}>{t('Min Qty')}</Text>
          <Text style={styles.tierColLabel}>{t('Max Qty')}</Text>
          <Text style={styles.tierColLabel}>{t('Price')}</Text>
          <View style={styles.tierRemoveSpacer} />
        </View>

        {tiers.map(tier => (
          <View key={tier.id} style={styles.tierRow}>
            <Stepper value={tier.minQty} onChange={v => updateTier(tier.id, 'minQty', v)} />
            <Stepper value={tier.maxQty} onChange={v => updateTier(tier.id, 'maxQty', v)} />
            <TextInput
              value={tier.price}
              onChangeText={text => updateTier(tier.id, 'price', text.replace(/[^0-9.]/g, ''))}
              placeholder="0"
              placeholderTextColor="#A8A8B7"
              keyboardType="decimal-pad"
              style={styles.tierTextInput}
            />
            <Pressable onPress={() => removeTier(tier.id)} style={styles.tierRemoveBtn}>
              <Text style={styles.tierRemoveText}>✕</Text>
            </Pressable>
          </View>
        ))}

        <Pressable onPress={addTier} style={styles.addTierBtn}>
          <Text style={styles.addTierText}>{t('+ Add Tier')}</Text>
        </Pressable>

        <Pressable
          disabled={publishing}
          onPress={handlePublish}
          style={({pressed}) => [styles.publishBtn, pressed && styles.btnPressed, publishing && styles.btnDisabled]}>
          <Text style={styles.publishBtnText}>
            {publishing ? (isEditMode ? t('Updating...') : t('Publishing...')) : isEditMode ? t('Update Product') : t('Publish Product')}
          </Text>
        </Pressable>
      </ScrollView>
      )}
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: hp(10),
  },
  loadingText: {
    fontSize: fp(1.5),
    color: '#6C6C7A',
  },
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#EFEFF5',
    paddingHorizontal: wp(5),
  },
  tabItem: {
    marginRight: wp(6),
    alignItems: 'center',
    paddingTop: hp(1.2),
    paddingBottom: hp(1.2),
  },
  tabLabel: {
    fontSize: fp(1.4),
    color: '#6C6C7A',
    fontWeight: '600',
  },
  tabLabelActive: {
    color: '#3F2E93',
    fontWeight: '800',
  },
  tabUnderline: {
    height: 2,
    width: '100%',
    backgroundColor: '#3F2E93',
    borderRadius: 1,
    marginTop: hp(0.6),
  },
  content: {
    paddingHorizontal: wp(5),
    paddingTop: hp(2),
    paddingBottom: hp(4),
  },
  sectionTitle: {
    fontSize: fp(1.6),
    fontWeight: '700',
    color: '#111118',
    marginTop: hp(1),
    marginBottom: hp(0.5),
  },
  divider: {
    height: 1,
    backgroundColor: '#EFEFF5',
    marginVertical: hp(2),
  },
  fieldGroup: {
    marginTop: hp(1.6),
  },
  fieldLabel: {
    fontSize: fp(1.25),
    fontWeight: '800',
    color: '#111118',
    marginBottom: hp(0.7),
  },
  selectBox: {
    height: hp(5.6),
    backgroundColor: '#EEF2FF',
    borderRadius: wp(2.5),
    paddingHorizontal: wp(4),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: {
    fontSize: fp(1.5),
    color: '#111118',
    fontWeight: '600',
    flex: 1,
  },
  selectPlaceholder: {
    color: '#A8A8B7',
    fontWeight: '400',
  },
  selectBoxDisabled: {
    opacity: 0.5,
  },
  selectChevron: {
    fontSize: fp(1.4),
    color: '#6C6C7A',
    marginLeft: wp(2),
  },
  optionsList: {
    backgroundColor: '#FFFFFF',
    borderRadius: wp(2.5),
    borderWidth: 1,
    borderColor: '#E6E8F0',
    marginTop: hp(0.5),
    overflow: 'hidden',
  },
  optionItem: {
    paddingVertical: hp(1.2),
    paddingHorizontal: wp(4),
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F8',
  },
  optionItemPressed: {
    backgroundColor: '#F3F4F8',
  },
  optionText: {
    fontSize: fp(1.4),
    color: '#111118',
  },
  tiersTitle: {
    marginTop: hp(2),
  },
  uploadBox: {
    height: hp(5.6),
    backgroundColor: '#EEF2FF',
    borderRadius: wp(2.5),
    paddingHorizontal: wp(4),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E6E8F0',
  },
  uploadText: {
    fontSize: fp(1.4),
    color: '#6C6C7A',
  },
  uploadIcon: {
    fontSize: fp(1.8),
    color: '#3F2E93',
  },
  thumbnailRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: hp(1.2),
  },
  thumbnailWrap: {
    width: wp(18),
    height: wp(18),
    marginRight: wp(2.5),
    marginBottom: hp(1.2),
    position: 'relative',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
    borderRadius: wp(2),
    backgroundColor: '#F3F4F8',
  },
  thumbnailRemove: {
    position: 'absolute',
    top: -wp(1.5),
    right: -wp(1.5),
    width: wp(5),
    height: wp(5),
    borderRadius: wp(2.5),
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  thumbnailRemoveText: {
    color: '#FFFFFF',
    fontSize: fp(1.1),
    fontWeight: '700',
  },
  tierLabelsRow: {
    flexDirection: 'row',
    marginTop: hp(1),
    marginBottom: hp(0.5),
  },
  tierColLabel: {
    flex: 1,
    fontSize: fp(1.1),
    color: '#6C6C7A',
    fontWeight: '600',
    marginRight: wp(2),
  },
  tierRemoveSpacer: {
    width: wp(8),
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(1.2),
  },
  stepper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8F9FC',
    borderRadius: wp(2),
    borderWidth: 1,
    borderColor: '#E6E8F0',
    paddingHorizontal: wp(1),
    marginRight: wp(2),
  },
  tierTextInput: {
    flex: 1,
    height: wp(7),
    backgroundColor: '#F8F9FC',
    borderRadius: wp(2),
    borderWidth: 1,
    borderColor: '#E6E8F0',
    paddingHorizontal: wp(2),
    marginRight: wp(2),
    fontSize: fp(1.3),
    color: '#111118',
    fontWeight: '600',
  },
  stepperBtn: {
    width: wp(7),
    height: wp(7),
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnPressed: {
    opacity: 0.6,
  },
  stepperBtnText: {
    fontSize: fp(1.8),
    color: '#3F2E93',
    fontWeight: '700',
  },
  stepperValue: {
    fontSize: fp(1.4),
    color: '#111118',
    fontWeight: '600',
  },
  tierRemoveBtn: {
    width: wp(8),
    height: wp(8),
    borderRadius: wp(4),
    borderWidth: 1,
    borderColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierRemoveText: {
    color: '#DC2626',
    fontSize: fp(1.4),
    fontWeight: '700',
  },
  addTierBtn: {
    alignSelf: 'flex-start',
    marginTop: hp(0.5),
    marginBottom: hp(2),
  },
  addTierText: {
    color: '#3F2E93',
    fontSize: fp(1.3),
    fontWeight: '700',
  },
  publishBtn: {
    backgroundColor: '#3F2E93',
    borderRadius: wp(5),
    paddingVertical: hp(1.5),
    alignItems: 'center',
    marginTop: hp(1),
  },
  publishBtnText: {
    color: '#FFFFFF',
    fontSize: fp(1.6),
    fontWeight: '700',
  },
  btnPressed: {
    opacity: 0.85,
  },
  btnDisabled: {
    opacity: 0.5,
  },
});

const Simpleproduct = withAuth(SimpleproductComponent);

export default Simpleproduct;
