// Smart Detox Advice Logic
export const getDetoxAdvice = (ingredients) => {
    if (!ingredients || ingredients.length === 0) return null;

    // 1. SUGAR SPIKE (Diabetes Risk)
    if (ingredients.some(i => i.riskCategory.includes('Sugar') || i.name.includes('sugar') || i.name.includes('syrup'))) {
        return {
            type: 'SUGAR',
            title: 'SUGAR SPIKE ALERT',
            tip: 'Walk for 15 mins or do 20 squats to stabilize insulin levels immediately.'
        };
    }

    // 2. SODIUM OVERLOAD (BP Risk)
    if (ingredients.some(i => i.riskCategory.includes('Heart') || i.name.includes('salt') || i.name.includes('sodium'))) {
        return {
            type: 'SALT',
            title: 'SODIUM OVERLOAD',
            tip: 'Drink 2 glasses of water & eat a Banana (Potassium) to flush out excess salt.'
        };
    }

    // 3. CAFFEINE / ENERGY CRASH
    if (ingredients.some(i => i.riskCategory.includes('Hyperactivity') || i.name.includes('caffeine'))) {
        return {
            type: 'CAFFEINE',
            title: 'CAFFEINE RUSH',
            tip: 'Drink plenty of water to avoid dehydration and headaches.'
        };
    }

    // 4. BAD FATS (Oily/Fried)
    if (ingredients.some(i => i.name.includes('oil') || i.name.includes('fat') || i.name.includes('palm'))) {
        return {
            type: 'FAT',
            title: 'GREASY FOOD',
            tip: 'Drink warm water or Green Tea to aid digestion. Avoid cold water for 30 mins.'
        };
    }

    return null;
};