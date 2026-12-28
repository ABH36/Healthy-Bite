const LONG_EDGE = 2000; // small print stays readable
const MAX_CHARS = 1_900_000; // the server refuses more

// Drawing the photo again makes it smaller and drops hidden data such as the place where it was taken
export const toJpeg = async (file) => {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, LONG_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    for (const quality of [0.88, 0.75, 0.6]) {
        const data = canvas.toDataURL('image/jpeg', quality).split(',')[1];
        if (data.length <= MAX_CHARS) return data;
    }
    throw new Error('Photo is too large');
};
