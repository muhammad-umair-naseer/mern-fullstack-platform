// @title      Cutting off decimals
// @difficulty 2
// @tags       numbers, bitwise
// @distractor -4 -4 -4
// @distractor -3 -3 -3
// @distractor -4 -3 -3
// @explain    Bitwise operators and Math.trunc drop the decimals, moving towards zero. Math.floor always goes down, to -4.
console.log(~~-3.7, Math.trunc(-3.7), Math.floor(-3.7));
