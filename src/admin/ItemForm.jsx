import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
import { uploadImage, deleteImage } from '../lib/storage';

export default function ItemForm({ item, categories, onClose, onSave }) {
  const { t } = useTranslation();
  const isEditing = !!item;
  
  const initialDisplayName = isEditing 
    ? (item.translations?.sq?.name || item.slug.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()))
    : '';

  const [displayName, setDisplayName] = useState(initialDisplayName);

  const initialPrices = item?.prices || { default: 0 };
  const hasSizes = initialPrices.s !== undefined;
  
  const [priceType, setPriceType] = useState(hasSizes ? 'sizes' : 'single');
  const [priceSingle, setPriceSingle] = useState(initialPrices.default || 0);
  const [priceS, setPriceS] = useState(initialPrices.s || 0);
  const [priceM, setPriceM] = useState(initialPrices.m || 0);
  const [priceL, setPriceL] = useState(initialPrices.l || 0);

  const [description, setDescription] = useState(item?.translations?.sq?.description || '');

  const [formData, setFormData] = useState({
    slug: item?.slug || '',
    category_id: item?.category_id || (categories[0]?.id || ''),
    image_url: item?.image_url || '',
    allergens: item?.allergens ? item.allergens.join(', ') : '',
    tags: item?.tags || [],
    is_available: item ? item.is_available : true,
    sort_order: item?.sort_order || 0,
    translations: item?.translations || {}
  });

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Secondary language translations (optional; Albanian name above is required)
  const [enName, setEnName] = useState(item?.translations?.en?.name || '');
  const [enDesc, setEnDesc] = useState(item?.translations?.en?.description || '');
  const [itName, setItName] = useState(item?.translations?.it?.name || '');
  const [itDesc, setItDesc] = useState(item?.translations?.it?.description || '');
  const [esName, setEsName] = useState(item?.translations?.es?.name || '');
  const [esDesc, setEsDesc] = useState(item?.translations?.es?.description || '');

  const handleDisplayNameChange = (e) => {
    const val = e.target.value;
    setDisplayName(val);
    const autoSlug = val.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    setFormData(prev => ({ ...prev, slug: autoSlug }));
  };

  const toggleTag = (tag) => {
    setFormData(prev => {
      const tags = prev.tags.includes(tag)
        ? prev.tags.filter(t => t !== tag)
        : [...prev.tags, tag];
      return { ...prev, tags };
    });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      if (formData.image_url) {
        await deleteImage(formData.image_url);
      }
      const url = await uploadImage(file);
      setFormData(prev => ({ ...prev, image_url: url }));
    } catch (err) {
      alert("Image upload failed: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    if (!displayName || !displayName.trim()) {
      alert(t('form.item.required'));
      setSaving(false);
      return;
    }

    try {
      const finalPrices = priceType === 'single' 
        ? { default: Number(priceSingle) }
        : { s: Number(priceS), m: Number(priceM), l: Number(priceL) };

      const payload = {
        slug: formData.slug,
        category_id: formData.category_id,
        prices: finalPrices,
        image_url: formData.image_url || null,
        allergens: formData.allergens.split(',').map(s => s.trim()).filter(Boolean),
        tags: formData.tags,
        is_available: formData.is_available,
        sort_order: parseInt(formData.sort_order, 10) || 0,
        translations: {
          ...formData.translations,
          sq: { name: displayName.trim(), description },
          ...(enName ? { en: { name: enName.trim(), description: enDesc } } : {}),
          ...(itName ? { it: { name: itName.trim(), description: itDesc } } : {}),
          ...(esName ? { es: { name: esName.trim(), description: esDesc } } : {})
        },
        updated_at: new Date().toISOString()
      };

      if (isEditing) {
        const { data: current, error: fetchErr } = await supabase
          .from('menu_items')
          .select('updated_at')
          .eq('id', item.id)
          .single();

        if (fetchErr) throw fetchErr;

        if (current.updated_at !== item.updated_at) {
          alert('This item was modified elsewhere. Reload before saving.');
          setSaving(false);
          return;
        }

        const { error } = await supabase
          .from('menu_items')
          .update(payload)
          .eq('id', item.id);
          
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('menu_items')
          .insert([payload]);
          
        if (error) throw error;
      }

      onSave();
    } catch (err) {
      alert(`Save failed: ${err.message}`);
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-warm-900/40 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-[500px] max-h-[90vh] overflow-hidden flex flex-col font-sans shadow-2xl border border-warm-200">
        
        {/* Header */}
        <div className="p-[20px_24px_16px] border-b border-warm-200 flex items-center justify-between shrink-0 bg-warm-50">
          <div className="text-[16px] font-bold text-warm-900">{isEditing ? 'Edit dish' : 'Add new dish'}</div>
          <button onClick={onClose} className="text-[20px] text-warm-400 hover:text-warm-900 cursor-pointer bg-transparent border-none leading-none">
            ✕
          </button>
        </div>
        
        {/* Body */}
        <div className="p-[20px_24px] flex flex-col gap-5 overflow-y-auto">
          
          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-semibold text-warm-500 uppercase tracking-wider">
              {t('form.item.nameSq')}
            </label>
            <input 
              type="text" 
              required
              className="px-3.5 py-2.5 rounded-lg border border-warm-200 text-[13.5px] bg-white text-warm-900 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all"
              placeholder={t('form.item.nameSqPlaceholder')}
              value={displayName}
              onChange={handleDisplayNameChange}
            />
            <span className="text-[11px] text-red-500 font-medium">{t('form.item.required')}</span>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-semibold text-warm-500 uppercase tracking-wider">{t('form.item.descSq')}</label>
            <textarea 
              className="px-3.5 py-2.5 rounded-lg border border-warm-200 text-[13.5px] bg-white text-warm-900 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 transition-all resize-none h-20"
              placeholder={t('form.item.descSqPlaceholder')}
              value={description}
              onChange={e => setDescription(e.target.value)}
            />
          </div>

          {/* Secondary languages (optional) */}
          <div className="bg-warm-50 rounded-lg p-3 border border-warm-200 flex flex-col gap-2">
            <span className="text-[12px] font-semibold text-warm-500 uppercase tracking-wider">Gjuhë të tjera (opcionale)</span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-warm-600 uppercase tracking-wider">Anglisht</label>
                <input 
                  type="text" 
                  className="px-3 py-2 rounded-lg border border-warm-200 text-[12.5px] bg-white text-warm-900 focus:outline-none focus:border-brand-500"
                  placeholder="Name"
                  value={enName}
                  onChange={e => setEnName(e.target.value)}
                />
                <textarea 
                  className="px-3 py-2 rounded-lg border border-warm-200 text-[12.5px] bg-white text-warm-900 focus:outline-none focus:border-brand-500 resize-none h-[72px]"
                  placeholder="Description"
                  value={enDesc}
                  onChange={e => setEnDesc(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-warm-600 uppercase tracking-wider">Italisht</label>
                <input 
                  type="text" 
                  className="px-3 py-2 rounded-lg border border-warm-200 text-[12.5px] bg-white text-warm-900 focus:outline-none focus:border-brand-500"
                  placeholder="Nome"
                  value={itName}
                  onChange={e => setItName(e.target.value)}
                />
                <textarea 
                  className="px-3 py-2 rounded-lg border border-warm-200 text-[12.5px] bg-white text-warm-900 focus:outline-none focus:border-brand-500 resize-none h-[72px]"
                  placeholder="Descrizione"
                  value={itDesc}
                  onChange={e => setItDesc(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold text-warm-600 uppercase tracking-wider">Spanjëllisht</label>
                <input 
                  type="text" 
                  className="px-3 py-2 rounded-lg border border-warm-200 text-[12.5px] bg-white text-warm-900 focus:outline-none focus:border-brand-500"
                  placeholder="Nombre"
                  value={esName}
                  onChange={e => setEsName(e.target.value)}
                />
                <textarea 
                  className="px-3 py-2 rounded-lg border border-warm-200 text-[12.5px] bg-white text-warm-900 focus:outline-none focus:border-brand-500 resize-none h-[72px]"
                  placeholder="Descripción"
                  value={esDesc}
                  onChange={e => setEsDesc(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-semibold text-warm-500 uppercase tracking-wider">{t('form.slug')}</label>
            <input 
              type="text" 
              required
              className="px-3.5 py-2.5 rounded-lg border border-warm-200 text-[13px] bg-warm-50 text-warm-600 font-mono focus:outline-none focus:border-brand-500 focus:bg-white transition-all"
              value={formData.slug}
              onChange={e => setFormData({...formData, slug: e.target.value})}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-semibold text-warm-500 uppercase tracking-wider">{t('form.category')}</label>
            <select 
              className="px-3.5 py-2.5 rounded-lg border border-warm-200 text-[13.5px] bg-white text-warm-900 focus:outline-none focus:border-brand-500 transition-all cursor-pointer"
              value={formData.category_id}
              onChange={e => setFormData({...formData, category_id: e.target.value})}
            >
              {categories.map(c => <option key={c.id} value={c.id}>{c.emoji || '🍕'} {c.id}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-semibold text-warm-500 uppercase tracking-wider">{t('form.pricing')}</label>
            <div className="flex gap-1.5 mb-2">
              <button 
                type="button"
                onClick={() => setPriceType('single')}
                className={`px-4 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer ${
                  priceType === 'single' ? 'bg-warm-900 text-white border-warm-900 shadow-sm' : 'bg-white text-warm-600 border-warm-200 hover:bg-warm-50'
                }`}
              >
                {t('form.singlePrice')}
              </button>
              <button 
                type="button"
                onClick={() => setPriceType('sizes')}
                className={`px-4 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer ${
                  priceType === 'sizes' ? 'bg-warm-900 text-white border-warm-900 shadow-sm' : 'bg-white text-warm-600 border-warm-200 hover:bg-warm-50'
                }`}
              >
                {t('form.sizes')}
              </button>
            </div>

            {priceType === 'single' ? (
              <div className="flex gap-3">
                <div className="flex-1 flex flex-col">
                  <div className="text-[10px] font-bold text-warm-400 uppercase tracking-wider bg-warm-50 rounded-t-lg px-2 py-1.5 text-center border border-warm-200 border-b-0">{t('form.singlePrice')}</div>
                  <input type="number" required min="0" value={priceSingle} onChange={e => setPriceSingle(e.target.value)} className="rounded-b-lg text-center font-medium border border-warm-200 p-2 text-[13.5px] focus:outline-none focus:border-brand-500" />
                </div>
                <div className="flex-1"></div>
                <div className="flex-1"></div>
              </div>
            ) : (
              <div className="flex gap-3">
                <div className="flex-1 flex flex-col">
                  <div className="text-[10px] font-bold text-warm-400 uppercase tracking-wider bg-warm-50 rounded-t-lg px-2 py-1.5 text-center border border-warm-200 border-b-0">{t('form.priceS')}</div>
                  <input type="number" required min="0" value={priceS} onChange={e => setPriceS(e.target.value)} className="rounded-b-lg text-center font-medium border border-warm-200 p-2 text-[13.5px] focus:outline-none focus:border-brand-500" />
                </div>
                <div className="flex-1 flex flex-col">
                  <div className="text-[10px] font-bold text-warm-400 uppercase tracking-wider bg-warm-50 rounded-t-lg px-2 py-1.5 text-center border border-warm-200 border-b-0">{t('form.priceM')}</div>
                  <input type="number" required min="0" value={priceM} onChange={e => setPriceM(e.target.value)} className="rounded-b-lg text-center font-medium border border-warm-200 p-2 text-[13.5px] focus:outline-none focus:border-brand-500" />
                </div>
                <div className="flex-1 flex flex-col">
                  <div className="text-[10px] font-bold text-warm-400 uppercase tracking-wider bg-warm-50 rounded-t-lg px-2 py-1.5 text-center border border-warm-200 border-b-0">{t('form.priceL')}</div>
                  <input type="number" required min="0" value={priceL} onChange={e => setPriceL(e.target.value)} className="rounded-b-lg text-center font-medium border border-warm-200 p-2 text-[13.5px] focus:outline-none focus:border-brand-500" />
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-semibold text-warm-500 uppercase tracking-wider">{t('form.image')}</label>
            <div className="flex items-center gap-4">
              {formData.image_url ? (
                <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-warm-200 shadow-sm shrink-0">
                  <img src={formData.image_url} alt="" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => setFormData({...formData, image_url: ''})} className="absolute top-1 right-1 bg-white/80 text-red-600 rounded-full w-5 h-5 flex items-center justify-center text-xs cursor-pointer border-none shadow-sm hover:bg-white">✕</button>
                </div>
              ) : (
                <div className="w-16 h-16 rounded-lg bg-warm-50 border border-warm-200 border-dashed flex items-center justify-center text-warm-400 shrink-0">
                  🖼️
                </div>
              )}
              <div className="flex-1">
                <input 
                  type="file" 
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={handleImageUpload}
                  disabled={uploading}
                  className="block w-full text-sm text-warm-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 cursor-pointer"
                />
                {uploading && <div className="text-[11px] text-brand-600 mt-1 font-medium animate-pulse">{t('form.uploading')}</div>}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-semibold text-warm-500 uppercase tracking-wider">{t('form.tags')}</label>
            <div className="flex gap-2">
              <button 
                type="button" 
                onClick={() => toggleTag('vegetarian')}
                className={`text-[12px] px-3.5 py-1.5 rounded-full font-semibold border transition-colors cursor-pointer ${
                  formData.tags.includes('vegetarian') ? 'bg-emerald-50 text-emerald-700 border-emerald-200 shadow-sm' : 'bg-white text-warm-500 border-warm-200 hover:bg-warm-50'
                }`}
              >
                {formData.tags.includes('vegetarian') ? `✓ ${t('form.tagVegetarian')}` : `+ ${t('form.tagVegetarian')}`}
              </button>
              <button 
                type="button" 
                onClick={() => toggleTag('spicy')}
                className={`text-[12px] px-3.5 py-1.5 rounded-full font-semibold border transition-colors cursor-pointer ${
                  formData.tags.includes('spicy') ? 'bg-red-50 text-red-700 border-red-200 shadow-sm' : 'bg-white text-warm-500 border-warm-200 hover:bg-warm-50'
                }`}
              >
                {formData.tags.includes('spicy') ? `✓ ${t('form.tagSpicy')}` : `+ ${t('form.tagSpicy')}`}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[12px] font-semibold text-warm-500 uppercase tracking-wider">{t('form.allergens')}</label>
            <input 
              type="text" 
              className="px-3.5 py-2.5 rounded-lg border border-warm-200 text-[13.5px] bg-white text-warm-900 focus:outline-none focus:border-brand-500 transition-all"
              placeholder="gluten, dellë, arrë"
              value={formData.allergens}
              onChange={e => setFormData({...formData, allergens: e.target.value})}
            />
          </div>

          <div className="flex gap-6 items-end mt-2">
            <div className="flex flex-col gap-1.5 w-[100px]">
              <label className="text-[12px] font-semibold text-warm-500 uppercase tracking-wider">{t('form.sortOrder')}</label>
              <input 
                type="number" 
                className="px-3.5 py-2.5 rounded-lg border border-warm-200 text-[13.5px] bg-white text-warm-900 focus:outline-none focus:border-brand-500 transition-all"
                placeholder="0"
                value={formData.sort_order}
                onChange={e => setFormData({...formData, sort_order: e.target.value})}
              />
            </div>

            <div className="flex items-center gap-3 pb-2.5 cursor-pointer group" onClick={() => setFormData({...formData, is_available: !formData.is_available})}>
              <div className={`w-10 h-5.5 rounded-full relative transition-colors shadow-inner ${formData.is_available ? 'bg-emerald-500' : 'bg-warm-300'}`}>
                <div className={`absolute top-[2px] w-4.5 h-4.5 rounded-full bg-white transition-all shadow-sm ${formData.is_available ? 'left-[20px]' : 'left-[2px]'}`}></div>
              </div>
              <span className="text-[13px] text-warm-800 font-semibold select-none group-hover:text-warm-900 transition-colors">{t('admin.availableToCustomers')}</span>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-[16px_24px] border-t border-warm-200 flex justify-end gap-3 shrink-0 bg-warm-50 rounded-b-2xl">
          <button 
            type="button" 
            onClick={onClose}
            className="px-5 py-2 rounded-lg border border-warm-300 bg-white text-[13.5px] font-medium text-warm-700 cursor-pointer hover:bg-warm-100 transition-all shadow-sm"
          >
            {t('admin.cancel')}
          </button>
          <button 
            type="button"
            onClick={handleSubmit}
            disabled={saving || uploading}
            className="px-6 py-2 rounded-lg border-none bg-brand-500 text-white text-[13.5px] font-semibold cursor-pointer hover:bg-brand-600 disabled:opacity-50 transition-all shadow-sm"
          >
            {saving ? t('admin.saving') : t('form.item.save')}
          </button>
        </div>
      </div>
    </div>
  );
}
