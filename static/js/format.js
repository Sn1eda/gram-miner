export const toNumber = (value) => Number(value) || 0;

export const gram = (value, digits = 8) => toNumber(value).toFixed(digits);
