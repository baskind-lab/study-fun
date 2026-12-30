/** A sum as it is shown on the screen ("34 + 7 × 2"), worked out: × and ÷ before + and −. */
export const calc = (sum: string): number =>
  sum
    .replace(/[−–]/g, '-')
    .replace(/[\s,()]/g, '')
    .split(/(?=[+-])/)
    .reduce((total, term) => {
      const [first = '', ...rest] = term.split(/(?=[×÷:])/);
      return total + rest.reduce((v, f) => (f[0] === '×' ? v * +f.slice(1) : v / +f.slice(1)), Number(first));
    }, 0);
