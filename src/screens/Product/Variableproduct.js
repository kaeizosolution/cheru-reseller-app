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
const MAX_ATTRIBUTES = 3;

const toTitleCase = str => (str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : '');

const createTier = () => ({id: `${Date.now()}-${Math.random()}`, minQty: 0, maxQty: 0, price: ''});

const createVariation = () => ({
  id: `${Date.now()}-${Math.random()}`,
  serverVariationId: null,
  attributeValues: {},
  media: [],
  existingImages: [],
  stock: '',
  tiers: [createTier()],
});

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

const VariableproductComponent = ({navigation, route}) => {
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
  const [description, setDescription] = useState('');
  const [productVideo, setProductVideo] = useState(null);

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

  const [attributes, setAttributes] = useState([]);
  const [attributesLoading, setAttributesLoading] = useState(false);
  const [attributeSearch, setAttributeSearch] = useState('');
  const [selectedAttributes, setSelectedAttributes] = useState([]);
  const [attributeValues, setAttributeValues] = useState({});
  const [attributeValuesLoading, setAttributeValuesLoading] = useState({});

  const [variations, setVariations] = useState([createVariation()]);
  const [publishing, setPublishing] = useState(false);
  const [productLoading, setProductLoading] = useState(false);

  const showToast = msg => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    } else {
      Alert.alert(msg);
    }
  };

  const normalizeOption = raw => ({
    id: raw.id ?? raw.brand_id ?? raw.attribute_item_id ?? raw.attribute_id,
    name: raw.name,
  });

  const fetchCategories = async (parentId, setOptions, setLoading) => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return [];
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
        return [];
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

  const fetchAttributes = async () => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    try {
      setAttributesLoading(true);
      const res = await fetch(`${APIURL}/api/v1/vendor/products/attributes`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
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
        const msg = (json && (json.message || json.error)) || t('Failed to load attributes');
        showToast(msg);
        return;
      }

      setAttributes((json?.data?.attributes || []).map(normalizeOption));
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setAttributesLoading(false);
    }
  };

  const fetchAttributeValues = async attributeId => {
    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    try {
      setAttributeValuesLoading(prev => ({...prev, [attributeId]: true}));
      const body = new FormData();
      body.append('attribute_id', attributeId);

      const res = await fetch(`${APIURL}/api/v1/vendor/products/attribute_values`, {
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
        const msg = (json && (json.message || json.error)) || t('Failed to load attribute values');
        showToast(msg);
        return;
      }

      const list = (json?.data?.attribute_values || []).map(normalizeOption);
      setAttributeValues(prev => ({...prev, [attributeId]: list}));
    } catch (e) {
      showToast(t('Network error. Please try again'));
    } finally {
      setAttributeValuesLoading(prev => ({...prev, [attributeId]: false}));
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
      setDescription(data.description || '');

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

      const apiVariations = Array.isArray(data.variations) ? data.variations : [];
      const attrIdsUsed = new Set();

      const mappedVariations = apiVariations.map(apiVariation => {
        const attributeValuesMap = {};
        Object.entries(apiVariation.attr || {}).forEach(([attrIdStr, valIdStr]) => {
          const attrId = Number(attrIdStr);
          attrIdsUsed.add(attrId);
          attributeValuesMap[attrId] = {id: Number(valIdStr)};
        });

        const tiers =
          Array.isArray(apiVariation.price_tiers) && apiVariation.price_tiers.length > 0
            ? apiVariation.price_tiers.map(tier => ({
                id: tier.price_id,
                minQty: tier.min_qty ?? 0,
                maxQty: tier.max_qty ?? 0,
                price: String(tier.price ?? ''),
              }))
            : [createTier()];

        return {
          id: apiVariation.variation_id,
          serverVariationId: apiVariation.variation_id,
          attributeValues: attributeValuesMap,
          media: [],
          existingImages: Array.isArray(apiVariation.images) ? apiVariation.images : [],
          stock: apiVariation.stock != null ? String(apiVariation.stock) : '',
          tiers,
        };
      });

      if (mappedVariations.length > 0) {
        setVariations(mappedVariations);
      }
      if (attrIdsUsed.size > 0) {
        setSelectedAttributes(Array.from(attrIdsUsed));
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
        await fetchProductDetail(productId, topCategories);
      }
    };
    init();
    fetchAttributes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    selectedAttributes.forEach(attrId => {
      if (!attributeValues[attrId] && !attributeValuesLoading[attrId]) {
        fetchAttributeValues(attrId);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAttributes]);

  useEffect(() => {
    setVariations(prev =>
      prev.map(v => {
        let changed = false;
        const updatedAttrValues = {...v.attributeValues};
        Object.keys(updatedAttrValues).forEach(attrId => {
          const val = updatedAttrValues[attrId];
          if (val && !val.name && attributeValues[attrId]) {
            const match = attributeValues[attrId].find(o => String(o.id) === String(val.id));
            if (match) {
              updatedAttrValues[attrId] = match;
              changed = true;
            }
          }
        });
        return changed ? {...v, attributeValues: updatedAttrValues} : v;
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attributeValues]);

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
    if (tab === 'simple') {
      navigation.navigate('Simpleproduct');
    }
  };

  const toggleAttribute = id => {
    if (isEditMode) {
      showToast(t('Attributes cannot be changed once a product is created'));
      return;
    }
    setSelectedAttributes(prev => {
      if (prev.includes(id)) {
        return prev.filter(a => a !== id);
      }
      if (prev.length >= MAX_ATTRIBUTES) {
        showToast(t('You can select maximum {{count}} attributes', {count: MAX_ATTRIBUTES}));
        return prev;
      }
      return [...prev, id];
    });
  };

  const filteredAttributes = attributes.filter(attr =>
    attr.name.toLowerCase().includes(attributeSearch.trim().toLowerCase()),
  );

  const addVariation = () => {
    setVariations(prev => [...prev, createVariation()]);
  };

  const removeVariation = variationId => {
    setVariations(prev => prev.filter(v => v.id !== variationId));
  };

  const setVariationAttributeValue = (variationId, attrId, value) => {
    setVariations(prev =>
      prev.map(v => (v.id === variationId ? {...v, attributeValues: {...v.attributeValues, [attrId]: value}} : v)),
    );
  };

  const setVariationStock = (variationId, value) => {
    setVariations(prev => prev.map(v => (v.id === variationId ? {...v, stock: value} : v)));
  };

  const addVariationTier = variationId => {
    setVariations(prev =>
      prev.map(v => (v.id === variationId ? {...v, tiers: [...v.tiers, createTier()]} : v)),
    );
  };

  const removeLastVariationTier = variationId => {
    setVariations(prev => prev.map(v => (v.id === variationId ? {...v, tiers: v.tiers.slice(0, -1)} : v)));
  };

  const updateVariationTier = (variationId, tierId, field, value) => {
    setVariations(prev =>
      prev.map(v =>
        v.id === variationId
          ? {...v, tiers: v.tiers.map(tier => (tier.id === tierId ? {...tier, [field]: value} : tier))}
          : v,
      ),
    );
  };

  const pickVariationMedia = async variationId => {
    const variation = variations.find(v => v.id === variationId);
    if (!variation) {
      return;
    }
    if (variation.media.length >= MAX_MEDIA) {
      showToast(t('You can upload a maximum of {{count}} images', {count: MAX_MEDIA}));
      return;
    }

    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: MAX_MEDIA - variation.media.length,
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
        setVariations(prev =>
          prev.map(v => (v.id === variationId ? {...v, media: [...v.media, ...valid].slice(0, MAX_MEDIA)} : v)),
        );
      }
    } catch (e) {
      showToast(t('Failed to pick image'));
    }
  };

  const removeVariationMedia = (variationId, uri) => {
    setVariations(prev =>
      prev.map(v => (v.id === variationId ? {...v, media: v.media.filter(m => m.uri !== uri)} : v)),
    );
  };

  const pickProductVideo = async () => {
    try {
      const result = await launchImageLibrary({mediaType: 'video', selectionLimit: 1});

      if (result.didCancel) {
        return;
      }

      if (result.errorCode) {
        showToast(t('Failed to pick video'));
        return;
      }

      const asset = (result.assets || [])[0];
      if (asset) {
        setProductVideo(asset);
      }
    } catch (e) {
      showToast(t('Failed to pick video'));
    }
  };

  const removeProductVideo = () => {
    setProductVideo(null);
  };

  const handlePublish = async () => {
    if (!productName.trim()) {
      showToast(t('Please enter a product name'));
      return;
    }

    if (!category?.id) {
      showToast(t('Please select a category'));
      return;
    }

    if (variations.length === 0) {
      showToast(t('Please add at least one variation'));
      return;
    }

    const token = await getAccessToken();
    if (!token) {
      showToast(t('Please login again'));
      navigation?.navigate?.('Login');
      return;
    }

    const subCatId = subSubCategory?.id ?? subCategory?.id;

    try {
      setPublishing(true);
      const body = new FormData();
      if (isEditMode) {
        body.append('product_id', productId);
      }
      body.append('product_type', 'variable');
      body.append('product_name', productName);
      body.append('cat', category.id);
      if (subCatId) {
        body.append('sub_cat', subCatId);
      }
      if (brand?.id) {
        body.append('brand_id', brand.id);
      }
      body.append('description', description);
      body.append('sku', sku);

      if (productVideo) {
        body.append('product_video', {
          uri: productVideo.uri,
          type: productVideo.type || 'video/mp4',
          name: productVideo.fileName || 'video.mp4',
        });
      }

      variations.forEach((variation, vIdx) => {
        const varIndex = vIdx + 1;

        if (variation.serverVariationId) {
          body.append(`vars[${varIndex}][variation_id]`, variation.serverVariationId);
        }

        Object.entries(variation.attributeValues).forEach(([attrId, val]) => {
          if (val?.id) {
            body.append(`vars[${varIndex}][attr][${attrId}]`, val.id);
          }
        });

        variation.tiers.forEach(tier => {
          body.append(`vars[${varIndex}][min_qty][]`, tier.minQty);
          body.append(`vars[${varIndex}][max_qty][]`, tier.maxQty);
          body.append(`vars[${varIndex}][price][]`, tier.price);
        });

        body.append(`vars[${varIndex}][stock]`, variation.stock);

        variation.media.forEach((asset, idx) => {
          body.append(`variation_images[${varIndex}][]`, {
            uri: asset.uri,
            type: asset.type || 'image/jpeg',
            name: asset.fileName || `image_${varIndex}_${idx}.jpg`,
          });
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
        const msg = (json && (json.message || json.error)) || (isEditMode ? t('Failed to update product') : t('Failed to publish product'));
        showToast(msg);
        return;
      }

      showToast(json.message || `Product ${isEditMode ? 'updated' : 'published'}`);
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
        <Pressable style={styles.tabItem} onPress={() => handleTabPress('simple')}>
          <Text style={styles.tabLabel}>{t('Simple Product')}</Text>
        </Pressable>
        <Pressable style={styles.tabItem}>
          <Text style={[styles.tabLabel, styles.tabLabelActive]}>{t('Variable Product')}</Text>
          <View style={styles.tabUnderline} />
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

        <Text style={styles.sectionTitle}>{t('1. Search & Select Attributes')}</Text>

        <TextInput
          value={attributeSearch}
          onChangeText={setAttributeSearch}
          placeholder={t('Search Attributes...')}
          placeholderTextColor="#A8A8B7"
          style={styles.searchInput}
        />

        {attributesLoading ? (
          <Text style={styles.attributesStatusText}>{t('Loading attributes...')}</Text>
        ) : filteredAttributes.length === 0 ? (
          <Text style={styles.attributesStatusText}>{t('No attributes found')}</Text>
        ) : (
          <View style={styles.attributeRow}>
            {filteredAttributes.map(attr => {
              const isSelected = selectedAttributes.includes(attr.id);
              return (
                <Pressable
                  key={attr.id}
                  onPress={() => toggleAttribute(attr.id)}
                  style={({pressed}) => [
                    styles.attributeChip,
                    isSelected && styles.attributeChipSelected,
                    isEditMode && !isSelected && styles.attributeChipDisabled,
                    pressed && styles.btnPressed,
                  ]}>
                  <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                    {isSelected && <Text style={styles.checkboxTick}>✓</Text>}
                  </View>
                  <Text style={[styles.attributeChipText, isSelected && styles.attributeChipTextSelected]}>
                    {attr.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={styles.divider} />

        <Text style={styles.fieldLabel}>{t('Upload Product Video (Optional)')}</Text>
        <Pressable onPress={pickProductVideo} style={styles.uploadBox}>
          <Text style={styles.uploadText}>
            {productVideo ? productVideo.fileName || t('Video selected') : t('No file selected')}
          </Text>
          <Text style={styles.uploadIcon}>⬆</Text>
        </Pressable>
        {productVideo && (
          <Pressable onPress={removeProductVideo} style={styles.removeVideoBtn}>
            <Text style={styles.removeTierText}>{t('✕ Remove Video')}</Text>
          </Pressable>
        )}

        <View style={styles.divider} />

        <View style={styles.variationsHeaderRow}>
          <Text style={styles.sectionTitle}>{t('2. Variations & Pricing Matrix')}</Text>
          <Pressable onPress={addVariation}>
            <Text style={styles.addTierText}>{t('+ Add New Variation')}</Text>
          </Pressable>
        </View>

        {variations.map(variation => (
          <View key={variation.id} style={styles.variationCard}>
            {selectedAttributes.length > 0 && (
              <View style={styles.attrFieldRow}>
                {selectedAttributes.map(attrId => {
                  const attr = attributes.find(a => a.id === attrId);
                  const valuesForAttr = attributeValues[attrId] || [];
                  const selectedValue = variation.attributeValues[attrId];
                  return (
                    <View key={attrId} style={styles.attrFieldCol}>
                      <Dropdown
                        label={toTitleCase(attr?.name)}
                        placeholder={t('Select {{name}}', {name: toTitleCase(attr?.name)})}
                        value={selectedValue?.name}
                        options={valuesForAttr}
                        onSelect={opt => setVariationAttributeValue(variation.id, attrId, opt)}
                        loading={!!attributeValuesLoading[attrId]}
                      />
                    </View>
                  );
                })}
              </View>
            )}

            {variation.existingImages.length > 0 && (
              <>
                <Text style={styles.fieldLabel}>{t('Current Images')}</Text>
                <View style={styles.thumbnailRow}>
                  {variation.existingImages.map((img, idx) => (
                    <View key={img.id || idx} style={styles.thumbnailWrap}>
                      <Image source={{uri: img.url}} style={styles.thumbnail} />
                    </View>
                  ))}
                </View>
              </>
            )}

            <Text style={styles.fieldLabel}>{t('Upload Media (Max {{count}})', {count: MAX_MEDIA})}</Text>
            <Pressable onPress={() => pickVariationMedia(variation.id)} style={styles.uploadBox}>
              <Text style={styles.uploadText}>
                {variation.media.length === 0
                  ? t('No files selected')
                  : variation.media.length === 1
                  ? t('1 file selected')
                  : t('{{count}} files selected', {count: variation.media.length})}
              </Text>
              <Text style={styles.uploadIcon}>⬆</Text>
            </Pressable>

            {variation.media.length > 0 && (
              <View style={styles.thumbnailRow}>
                {variation.media.map((item, idx) => (
                  <View key={item.uri || idx} style={styles.thumbnailWrap}>
                    <Image source={{uri: item.uri}} style={styles.thumbnail} />
                    <Pressable
                      onPress={() => removeVariationMedia(variation.id, item.uri)}
                      style={styles.thumbnailRemove}>
                      <Text style={styles.thumbnailRemoveText}>✕</Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            )}

            <Text style={[styles.fieldLabel, styles.tierBlock]}>{t('Inventory')}</Text>
            <TextInput
              value={variation.stock}
              onChangeText={text => setVariationStock(variation.id, text.replace(/[^0-9]/g, ''))}
              placeholder="0"
              placeholderTextColor="#A8A8B7"
              keyboardType="number-pad"
              style={styles.tierTextInput}
            />

            {variation.tiers.map(tier => (
              <View key={tier.id} style={styles.tierBlock}>
                <View style={styles.tierFieldsRow}>
                  <View style={styles.tierFieldCol}>
                    <Text style={styles.tierColLabel}>{t('Min Qty')}</Text>
                    <Stepper value={tier.minQty} onChange={v => updateVariationTier(variation.id, tier.id, 'minQty', v)} />
                  </View>
                  <View style={styles.tierFieldCol}>
                    <Text style={styles.tierColLabel}>{t('Max Qty')}</Text>
                    <Stepper value={tier.maxQty} onChange={v => updateVariationTier(variation.id, tier.id, 'maxQty', v)} />
                  </View>
                  <View style={styles.tierFieldCol}>
                    <Text style={styles.tierColLabel}>{t('Price')}</Text>
                    <TextInput
                      value={tier.price}
                      onChangeText={text => updateVariationTier(variation.id, tier.id, 'price', text.replace(/[^0-9.]/g, ''))}
                      placeholder="0"
                      placeholderTextColor="#A8A8B7"
                      keyboardType="decimal-pad"
                      style={styles.tierTextInput}
                    />
                  </View>
                </View>
              </View>
            ))}

            <View style={styles.tierFooterRow}>
              <Pressable disabled={variation.tiers.length === 0} onPress={() => removeLastVariationTier(variation.id)}>
                <Text style={styles.removeTierText}>{t('+ Remove Tier')}</Text>
              </Pressable>
              <Pressable onPress={() => addVariationTier(variation.id)}>
                <Text style={styles.addTierText}>{t('+ Add Tier')}</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => removeVariation(variation.id)}
              style={({pressed}) => [styles.removeVariationBtn, pressed && styles.btnPressed]}>
              <Text style={styles.removeVariationText}>{t('🗑 Remove Variation')}</Text>
            </Pressable>
          </View>
        ))}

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
  selectBoxDisabled: {
    opacity: 0.5,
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
  searchInput: {
    height: hp(5.6),
    backgroundColor: '#EEF2FF',
    borderRadius: wp(2.5),
    paddingHorizontal: wp(4),
    fontSize: fp(1.5),
    color: '#111118',
    fontWeight: '600',
  },
  attributesStatusText: {
    fontSize: fp(1.3),
    color: '#6C6C7A',
    marginTop: hp(1.6),
  },
  attributeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: hp(1.6),
  },
  attributeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E6E8F0',
    backgroundColor: '#F8F9FC',
    borderRadius: wp(2.5),
    paddingVertical: hp(1),
    paddingHorizontal: wp(3),
    marginRight: wp(2.5),
    marginBottom: hp(1.2),
  },
  attributeChipSelected: {
    borderColor: '#3F2E93',
    backgroundColor: '#EEF2FF',
  },
  attributeChipDisabled: {
    opacity: 0.4,
  },
  checkbox: {
    width: wp(4.5),
    height: wp(4.5),
    borderRadius: wp(1),
    borderWidth: 1.5,
    borderColor: '#C7C9D9',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: wp(2),
  },
  checkboxSelected: {
    borderColor: '#3F2E93',
    backgroundColor: '#3F2E93',
  },
  checkboxTick: {
    color: '#FFFFFF',
    fontSize: fp(1.1),
    fontWeight: '700',
  },
  attributeChipText: {
    fontSize: fp(1.3),
    fontWeight: '700',
    color: '#6C6C7A',
  },
  attributeChipTextSelected: {
    color: '#3F2E93',
  },
  btnPressed: {
    opacity: 0.7,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  variationsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addTierText: {
    color: '#3F2E93',
    fontSize: fp(1.3),
    fontWeight: '700',
  },
  variationCard: {
    backgroundColor: '#F8F9FC',
    borderWidth: 1,
    borderColor: '#EFEFF5',
    borderRadius: wp(3),
    padding: wp(4),
    marginTop: hp(1.6),
  },
  attrFieldRow: {
    flexDirection: 'row',
    marginTop: hp(0.4),
  },
  attrFieldCol: {
    flex: 1,
    marginRight: wp(3),
  },
  uploadBox: {
    height: hp(5.6),
    backgroundColor: '#FFFFFF',
    borderRadius: wp(2.5),
    paddingHorizontal: wp(4),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E6E8F0',
    marginTop: hp(1.6),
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
  tierBlock: {
    marginTop: hp(1.2),
  },
  tierFieldsRow: {
    flexDirection: 'row',
  },
  tierFieldCol: {
    flex: 1,
    marginRight: wp(1.5),
  },
  tierColLabel: {
    fontSize: fp(1.05),
    color: '#6C6C7A',
    fontWeight: '600',
    marginBottom: hp(0.5),
  },
  tierTextInput: {
    height: hp(5.2),
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6E8F0',
    borderRadius: wp(2),
    paddingHorizontal: wp(2),
    fontSize: fp(1.2),
    color: '#111118',
    fontWeight: '600',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: wp(2),
    borderWidth: 1,
    borderColor: '#E6E8F0',
    paddingHorizontal: wp(0.5),
    height: hp(5.2),
  },
  stepperBtn: {
    width: wp(6),
    height: wp(6),
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnPressed: {
    opacity: 0.6,
  },
  stepperBtnText: {
    fontSize: fp(1.6),
    color: '#3F2E93',
    fontWeight: '700',
  },
  stepperValue: {
    fontSize: fp(1.15),
    color: '#111118',
    fontWeight: '600',
  },
  tierFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: hp(0.5),
  },
  removeTierText: {
    color: '#DC2626',
    fontSize: fp(1.3),
    fontWeight: '700',
  },
  removeVariationBtn: {
    alignSelf: 'flex-end',
    marginTop: hp(1.6),
  },
  removeVideoBtn: {
    alignSelf: 'flex-start',
    marginTop: hp(0.8),
  },
  removeVariationText: {
    color: '#DC2626',
    fontSize: fp(1.3),
    fontWeight: '700',
  },
  publishBtn: {
    backgroundColor: '#3F2E93',
    borderRadius: wp(5),
    paddingVertical: hp(1.5),
    alignItems: 'center',
    marginTop: hp(2.5),
  },
  publishBtnText: {
    color: '#FFFFFF',
    fontSize: fp(1.6),
    fontWeight: '700',
  },
});

const Variableproduct = withAuth(VariableproductComponent);

export default Variableproduct;
