// Generates Sasyavan farmer identity codes: SV-XXXXX (5 chars, no ambiguous letters)
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // excludes I, O, 0, 1

export function generateSvCode(): string {
  let code = 'SV-'
  for (let i = 0; i < 5; i++) {
    code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
  }
  return code
}

export function isValidSvCode(code: string): boolean {
  return /^SV-[A-Z2-9]{5}$/.test(code)
}