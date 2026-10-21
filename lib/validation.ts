// Form rules shared by the browser (inline errors) and server actions (final check).
// Each returns an error message, or undefined when the value is fine.

/** 0712345678 / +254712345678 / 712345678 → 254712345678, or null if not a Kenyan mobile number. */
export function normalizePhone(input: string) {
  const local = input.replace(/\D/g, "").replace(/^(254|0)/, "");
  return /^[17]\d{8}$/.test(local) ? `254${local}` : null;
}

export const displayPhone = (p: string) =>
  `0${p.slice(3, 6)} ${p.slice(6, 9)} ${p.slice(9)}`;

export const limits = { name: 80, email: 120, address: 200, notes: 500 };

export const rules = {
  name: (v: string) => {
    const t = v.trim();
    if (!t) return "Enter your full name.";
    if (t.length < 2) return "Name looks too short.";
    if (t.length > limits.name)
      return `Keep it under ${limits.name} characters.`;
  },
  phone: (v: string) => {
    if (!v.trim()) return "Enter your M-Pesa phone number.";
    const digits = v.replace(/\D/g, "").replace(/^(254|0)/, "");
    if (!/^[17]/.test(digits)) return "Number should start with 07 or 01.";
    if (digits.length < 9)
      return `That's ${9 - digits.length} digit${digits.length === 8 ? "" : "s"} short.`;
    if (!normalizePhone(v)) return "That number has too many digits.";
  },
  email: (v: string) => {
    const t = v.trim();
    if (t && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t))
      return "Check your email address, e.g. jane@gmail.com.";
    if (t.length > limits.email) return "Email is too long.";
  },
  address: (v: string) => {
    const t = v.trim();
    if (!t) return "Enter your delivery address.";
    if (t.length < 8) return "Add more detail: estate, street and a landmark.";
    if (t.length > limits.address)
      return `Keep it under ${limits.address} characters.`;
  },
  notes: (v: string) =>
    v.length > limits.notes
      ? `Keep notes under ${limits.notes} characters.`
      : undefined,
  order: (v: string) => {
    const t = v.trim().toUpperCase();
    if (!t) return "Enter your order number.";
    if (!/^SC[2-9A-HJ-NP-Z]{8}$/.test(t))
      return "Order numbers look like SC7K2M9QXA (10 characters).";
  },
} satisfies Record<string, (v: string) => string | undefined>;

export type Rule = keyof typeof rules;
