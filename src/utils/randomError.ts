export function shouldSimulateRandomError(rate = 0.1): boolean {
  return Math.random() < rate;
}
