// Precomputed by splitting four digits into two subexpressions recursively.
// Keep 2–11 solutions with positive intermediates, counting commutations
// of addition or multiplication only once. Exclude additive-only shortcuts.
// Sorted inputs conceal the order of one example solution per set.
export const puzzles = `
3*(2+(2+4)) 3*(4+(7-3)) (2+4)*(7-3) (6*(7-2))-6 3*(9-(5/5)) (3*(5+5))-6 3+(3*(2+5))
(4*5)+(9-5) (2*3)+(3*6) (3+9)*(9-7) 2*(9+(9-6)) (4*6)*(7-6) 8*(8-(2+3)) 4*((2*7)-8)
(8*(9+9))/6 (2*(6+7))-2 (6*7)-(3*6) (3*9)-(9-6) (4*7)-(9-5) (5*8)-(7+9) (2*9)+(3+3)
8*(9-(2*3)) (4*9)-(3+9) (3*7)+(7-4) (2*5)+(5+9) 8*(2+(9-8)) (4*(2+5))-4 4*(5+(8/8))
(5*7)-(4+7) (2*(7+8))-6 (6*(7+9))/4 4*(5+(9-8)) (2*4)+(7+9) (3*4)*(8-6) (2*7)+(4+6)
(3*(4+5))-3 (3*3)+(7+8) 9+(5*(9-6)) (3*8)*(9-8) (4*9)-(4+8) (2+(5*5))-3 (5-3)*(6+6)
(2*3)*(9-5) (6*7)-(9+9) (2+6)*(5-2) (6*8)-(3*8) (3+5)+(4*4) (3*(4+6))-6 (2*3)*(6-2)
8+(8*(7-5)) 3*(6+(7-5)) (4*7)-(8-4) 6*(5-(9-8)) (3*(2+8))-6 (2+6)+(4*4) 9+(3*(7-2))
8*(4-(6-5)) 4*(4+(7-5)) (9-3)*(9-5) (3*(4+7))-9 4*(3+(7-4)) (2*6)*(7-5) (4*5)+(6-2)
8*(5-(8-6)) (3*(3+7))-6 2*((2*9)-6) (2*3)+(9+9) (5*8)-(2*8) (2*3)*(7-3) (5+7)*(5-3)
(4*6)*(8-7) (2*7)+(2+8) (2*9)+(8-2) (5+7)*(6-4) (8*(9-5))-8 (2*(5+9))-4 (2*5)+(6+8)
(2*7)+(5+5) (3+3)*(9-5) (2*2)+(4*5) 6+(9*(8-6)) 2*(3+(4+5)) (2*8)+(3+5) (7*8)-(4*8)
(6*8)/(9-7) (5+7)*(8-6) (4*6)*(5-4) (7-3)*(9-3) (3*9)-(8-5) (3*5)+(4+5) (4*6)*(6-5)
(5*5)-(9-8) 3*(7+(7-6)) (3+9)*(6-4) 4*(7-(8-7)) (3*7)+(9-6) 9+(5*(6/2)) (2*5)+(7+7)
8*((3*3)-6) (3*(3+8))-9 (4-2)*(5+7) 6*(3+(5-4)) 3*((2*7)-6) (5*5)-(8-7) 2*(2+(3+7))
(3*8)*(8-7) (4*9)-(6+6) (2*(4+9))-2 3*(4+(9-5)) 8*(9-(2+4)) (3+9)*(8-6) (2*3)*(8-4)
(3*8)*(4-3) (2*(2*7))-4 (2*6)*(8-6) (3*7)+(8-5) (8*9)-(6*8) (5*5)-(7-6) (5*7)-(2+9)
8*(2+(8-7)) (2*8)+(2+6) (3*4)+(3+9) (2*4)+(8+8) (4*5)+(8-4) 8*(4-(9-8)) (4+8)*(6-4)
(2+7)+(3*5) 6+(6*(5-2)) (2*(6+9))-6 (4+8)*(9-7) 2*(5+(9-2)) (2*7)+(3+7) (6+6)*(9-7)
(4*9)-(3*4) (2*2)*(9-3) (2*4)*(7-4) 3*(7+(9-8)) (7-3)*(8-2) (3*(5+6))-9
`.trim().split(/\s+/).map(solution => ({
  digits: solution.match(/[1-9]/g).sort().map(Number), solution
}));

// Parse only single digits, parentheses and binary arithmetic. Four digits
// keep fraction numerators and denominators safely within exact integers.
export function check(digits, expression) {
  if (typeof expression !== 'string' || expression.length > 160) return false;
  if (!Array.isArray(digits) || digits.length !== 4) return false;
  const expected = [...digits];
  if (!expected.every(d => Number.isInteger(d) && d >= 1 && d <= 9)) return false;
  const text = expression.replace(/\s/g, '').replace(/[×xX]/g, '*')
                         .replace(/÷/g, '/').replace(/−/g, '-');
  const supplied = text.match(/[1-9]/g) || [];
  if (supplied.sort().join('') !== expected.sort().join('')) return false;

  let cursor = 0;
  function read(minimum = 1) {
    const token = text[cursor++];
    let a, b;
    if (token === '(') {
      [a, b] = read();
      if (text[cursor++] !== ')') throw SyntaxError();
    } else if (token >= '1' && token <= '9') {
      a = Number(token);
      b = 1;
    } else throw SyntaxError();

    while (cursor < text.length) {
      const op = text[cursor];
      const priority = '+-'.includes(op) ? 1 : '*/'.includes(op) ? 2 : 0;
      if (priority < minimum) break;
      cursor++;
      const [c, d] = read(priority + 1);
      if (op === '+') [a, b] = [a*d + b*c, b*d];
      if (op === '-') [a, b] = [a*d - b*c, b*d];
      if (op === '*') [a, b] = [a*c, b*d];
      if (op === '/') {
        if (!c) throw RangeError();
        [a, b] = [a*d, b*c];
      }
    }
    return [a, b];
  }

  try {
    const [num, den] = read();
    return cursor === text.length && num === 24 * den;
  } catch {
    return false;
  }
}
