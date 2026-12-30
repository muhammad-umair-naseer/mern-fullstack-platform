// @title      A very small integer
// @difficulty 4
// @tags       numbers, parsing
// @distractor 0
// @distractor NaN
// @distractor 1
// @explain    parseInt works on strings. 0.0000005 turns into the string "5e-7", and parseInt stops at the "e", leaving 5.
console.log(parseInt(0.0000005));
