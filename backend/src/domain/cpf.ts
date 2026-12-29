export function sanitizeCpf(value: string): string {
  return value.replace(/\D/g, '');
}

function calculateCheckDigit(digits: string, length: number): number {
  let sum = 0;

  for (let i = 0; i < length; i += 1) {
    sum += Number(digits[i]) * (length + 1 - i);
  }

  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

export function isValidCpf(value: string): boolean {
  const digits = sanitizeCpf(value);

  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) {
    return false;
  }

  const firstDigit = calculateCheckDigit(digits, 9);
  const secondDigit = calculateCheckDigit(digits, 10);

  return Number(digits[9]) === firstDigit && Number(digits[10]) === secondDigit;
}

export function maskCpf(value: string): string {
  const digits = sanitizeCpf(value);

  if (digits.length !== 11) {
    return '***.***.***-**';
  }

  return `***.${digits.slice(3, 6)}.${digits.slice(6, 9)}-**`;
}
