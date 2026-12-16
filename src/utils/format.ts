export function formatLempiras(amount: number): string {
  const num = Number(amount || 0);
  return `L. ${num.toLocaleString('es-HN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export const HONDURAS_DEPARTMENTS = [
  'Francisco Morazán',
  'Cortés',
  'Atlántida',
  'Yoro',
  'Comayagua',
  'Copán',
  'Choluteca',
  'El Paraíso',
  'Santa Bárbara',
  'Olancho',
  'Colón',
  'Intibucá',
  'Lempira',
  'La Paz',
  'Ocotepeque',
  'Valle',
  'Islas de la Bahía',
  'Gracias a Dios',
];

export function buildWhatsAppUrl(rawPhone: string | undefined, message: string): string | null {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length < 8) return null;
  const normalized = digits.startsWith('504') ? digits : `504${digits}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
