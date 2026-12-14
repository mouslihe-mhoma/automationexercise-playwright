/** Convertit un prix affiché (« Rs. 1200 ») en nombre (1200). */
export function parsePrice(text: string): number {
  const match = text.match(/Rs\.\s*(\d+)/);
  if (!match) throw new Error(`Prix illisible : « ${text} »`);
  return Number(match[1]);
}

/** Formate un nombre comme le site (1200 → « Rs. 1200 »). */
export function formatPrice(amount: number): string {
  return `Rs. ${amount}`;
}
