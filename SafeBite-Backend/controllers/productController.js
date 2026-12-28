const Product = require('../models/productModel');
const Label = require('../models/Label');
const { findAlternatives, present, save, LookupUnavailable } = require('../services/productService');
const { findForUser } = require('../services/labels');
const { peopleOf } = require('../services/people');

const BARCODE = /^[0-9]{8,14}$/;

// 1. SCAN
const getProductByBarcode = async (req, res) => {
    const { barcode } = req.params;
    if (!BARCODE.test(barcode)) return res.status(400).json({ message: 'Invalid barcode' });

    try {
        const product = await findForUser(barcode, req.user);
        if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

        const people = peopleOf(req.user);
        const data = present(product, people);
        const alternatives = data.status === 'OK' ? [] : await findAlternatives(product, people);
        res.json({ success: true, data, alternatives });
    } catch (err) {
        if (err instanceof LookupUnavailable) {
            return res.status(503).json({ success: false, message: 'The food database is not answering. Please try again.' });
        }
        console.error('Scan failed:', err.message);
        res.status(500).json({ message: 'Server Error' });
    }
};

// 2. ADD OR CORRECT A PRODUCT (admin)
const readGrams = (value) => (value === '' || value === undefined || value === null ? null : Number(value));

const addProduct = async (req, res) => {
    const { barcode, name, brand, ingredients, nutrition = {}, isDrink } = req.body || {};
    if (!BARCODE.test(String(barcode)) || typeof name !== 'string' || !name.trim() || typeof ingredients !== 'string') {
        return res.status(400).json({ message: 'Barcode (8 to 14 digits), name and ingredients are needed.' });
    }
    const values = { sugars: readGrams(nutrition.sugars), saturates: readGrams(nutrition.saturates), salt: readGrams(nutrition.salt) };
    if (Object.values(values).some(v => v !== null && !(v >= 0 && v <= 100))) {
        return res.status(400).json({ message: 'Nutrition values must be between 0 and 100 g.' });
    }

    try {
        const product = await save(String(barcode), {
            name: name.trim(), brand: String(brand || '').trim(), ingredientsText: ingredients.trim(), nutrition: values, isDrink: Boolean(isDrink)
        }, 'manual');
        await Label.updateMany({ barcode: String(barcode) }, { status: 'added' });
        res.status(201).json({ success: true, data: present(product) });
    } catch (err) {
        console.error('Add product failed:', err.message);
        res.status(500).json({ message: 'Could not save the product' });
    }
};

// 3. FIND PRODUCTS BY INGREDIENT
const searchByIngredient = async (req, res) => {
    const query = String(req.query.query || '').trim();
    if (query.length < 2 || query.length > 60) {
        return res.status(400).json({ message: 'Please type 2 to 60 characters.' });
    }

    try {
        // Escape the text so it is matched literally and cannot run as a pattern
        const match = { $regex: query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
        const products = await Product.find({ $or: [{ ingredientsText: match }, { ingredients: match }] }).limit(20).lean();
        const people = peopleOf(req.user);
        const data = products.map(p => present(p, people));
        res.json({ success: true, count: data.length, data });
    } catch (err) {
        console.error('Search failed:', err.message);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = { getProductByBarcode, addProduct, searchByIngredient };
