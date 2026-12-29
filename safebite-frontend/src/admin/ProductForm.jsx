import React from 'react';
import { BOX, FIELD, Field, Submit } from './ui';

const NUTRITION = { sugars: 'Sugar (g)', saturates: 'Saturated fat (g)', salt: 'Salt (g)' };

// Adds a product for everyone, or replaces one with the same barcode
const ProductForm = ({ product, onChange, onSubmit, busy }) => {
    const set = (key) => (e) => onChange({ ...product, [key]: e.target.value });
    return (
        <form onSubmit={onSubmit} className={`${BOX} max-w-xl mx-auto space-y-4`}>
            <h2 className="text-lg font-bold text-white">Add or correct a product</h2>
            <p className="text-sm text-gray-300">Everyone sees this product right away. Compare it with the pack first, above all the allergens.</p>
            <Field label="Barcode"><input required inputMode="numeric" value={product.barcode} onChange={set('barcode')} className={FIELD} /></Field>
            <Field label="Name"><input required maxLength={200} value={product.name} onChange={set('name')} className={FIELD} /></Field>
            <Field label="Brand"><input maxLength={100} value={product.brand} onChange={set('brand')} className={FIELD} /></Field>
            <Field label={'Ingredients, with "Contains" and "May contain"'}><textarea rows={6} value={product.ingredients} onChange={set('ingredients')} className={FIELD} /></Field>
            <div className="grid grid-cols-3 gap-2">
                {Object.entries(NUTRITION).map(([key, label]) => (
                    <Field key={key} label={label}>
                        <input type="number" min="0" max="100" step="any" value={product.nutrition[key]} className={FIELD}
                            onChange={e => onChange({ ...product, nutrition: { ...product.nutrition, [key]: e.target.value } })} />
                    </Field>
                ))}
            </div>
            <p className="text-sm text-gray-400">Per 100 g or 100 ml. Leave empty if the pack does not say.</p>
            <label className="flex items-center gap-2 text-sm text-gray-200">
                <input type="checkbox" checked={product.isDrink} onChange={e => onChange({ ...product, isDrink: e.target.checked })} /> This is a drink
            </label>
            <Submit busy={busy}>Add product</Submit>
        </form>
    );
};

export default ProductForm;
