/**
 * Arrondi identique à `round(x, d)` de Python : sur la valeur décimale EXACTE du double, demi au pair.
 *
 * `Math.round(x * 100) / 100` diffère de Python sur certains cas (erreur de la multiplication, demi vers le haut).
 * `toFixed(100)` donne le développement décimal exact du double (spécification ECMAScript), sur lequel on
 * applique la règle de Python. Indispensable pour une parité au centime près avec simulator/basket.py.
 */
export function pyRound(x: number, digits: number): number {
  if (!Number.isFinite(x) || x === 0) return x;
  const negative = x < 0;
  const [intPart, fracPart = ""] = Math.abs(x).toFixed(100).split(".");
  const kept = BigInt(`${intPart}${fracPart.slice(0, digits)}`);
  const rest = fracPart.slice(digits);
  const head = rest.charAt(0);
  const tailNonZero = /[1-9]/.test(rest.slice(1));
  const roundUp = head > "5" || (head === "5" && (tailNonZero || kept % 2n === 1n));
  const digitsStr = (roundUp ? kept + 1n : kept).toString().padStart(digits + 1, "0");
  const text = digits > 0 ? `${digitsStr.slice(0, -digits)}.${digitsStr.slice(-digits)}` : digitsStr;
  const value = Number(text);
  return negative ? -value : value;
}
