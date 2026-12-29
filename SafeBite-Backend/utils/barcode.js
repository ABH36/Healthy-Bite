const FORMAT = /^[0-9]{8,14}$/;

const isBarcode = (value) => typeof value === 'string' && FORMAT.test(value);

module.exports = { isBarcode };
