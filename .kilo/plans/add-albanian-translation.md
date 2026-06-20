# Plan: Fix ItemForm.jsx crash + Add Albanian translation

## Changes needed

### 1. `src/admin/ItemForm.jsx`

**Label update** (line 198): Change `Translations (IT, ES)` → `Translations (IT, ES, AL)`

**Crash fix + Albanian display** (lines 210-215): Replace the unconditional `es` rendering with optional chaining for both `es` and `al`:
```jsx
{formData.translations?.it?.name && (
  <div className="text-[12px] text-warm-600">
    <div>🇮🇹 {formData.translations.it.name}</div>
    {formData.translations?.es?.name && <div>🇪🇸 {formData.translations.es.name}</div>}
    {formData.translations?.al?.name && <div>🇦🇱 {formData.translations.al.name}</div>}
  </div>
)}
```

**handleAutoTranslate update** (lines 65-73): Add `al: translations.al` to the translations object:
```js
translations: {
  ...prev.translations,
  en: { name: displayName, description },
  it: translations.it,
  es: translations.es,
  al: translations.al
}
```

### 2. `src/lib/gemini.js`

**Prompt update** (line 33): Update the JSON structure line to include Albanian:
```json
{"it":{"name":"...","description":"..."},"es":{"name":"...","description":"..."},"al":{"name":"...","description":"..."}}
```

Also update the JSDoc comment on line 22 to mention Albanian.
