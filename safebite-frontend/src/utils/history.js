// The last five scans, kept only on this phone
export const saveToHistory = (barcode, product) => {
    const { name, brand, status, image } = product;
    const others = JSON.parse(localStorage.getItem('safebite_history') || '[]').filter(item => item.barcode !== barcode);
    localStorage.setItem('safebite_history', JSON.stringify([{ barcode, name, brand, status, image, fullData: product }, ...others].slice(0, 5)));
};
