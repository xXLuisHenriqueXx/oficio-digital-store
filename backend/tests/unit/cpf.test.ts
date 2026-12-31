import { describe, expect, it } from 'vitest';
import { isValidCpf, maskCpf, sanitizeCpf } from '../../src/domain/cpf';

describe('cpf domain rules', () => {
  it('sanitizes formatted cpf strings to digits only', () => {
    expect(sanitizeCpf('529.982.247-25')).toBe('52998224725');
    expect(sanitizeCpf(' 111.444.777-35 ')).toBe('11144477735');
  });

  it('accepts valid unformatted and formatted cpfs', () => {
    expect(isValidCpf('52998224725')).toBe(true);
    expect(isValidCpf('529.982.247-25')).toBe(true);
    expect(isValidCpf('11144477735')).toBe(true);
    expect(isValidCpf('123.456.789-09')).toBe(true);
  });

  it('rejects cpfs with invalid length', () => {
    expect(isValidCpf('')).toBe(false);
    expect(isValidCpf('5299822472')).toBe(false);
    expect(isValidCpf('529982247250')).toBe(false);
  });

  it('rejects repeated digit sequences', () => {
    expect(isValidCpf('00000000000')).toBe(false);
    expect(isValidCpf('11111111111')).toBe(false);
    expect(isValidCpf('999.999.999-99')).toBe(false);
  });

  it('rejects cpfs with invalid check digits', () => {
    expect(isValidCpf('52998224715')).toBe(false);
    expect(isValidCpf('52998224726')).toBe(false);
    expect(isValidCpf('12345678900')).toBe(false);
  });

  it('masks cpf preserving only middle digits', () => {
    expect(maskCpf('52998224725')).toBe('***.982.247-**');
    expect(maskCpf('529.982.247-25')).toBe('***.982.247-**');
  });
});
