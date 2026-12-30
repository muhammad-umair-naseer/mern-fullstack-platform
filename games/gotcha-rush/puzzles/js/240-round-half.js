// @title      Rounding the halves
// @difficulty 3
// @tags       numbers, math
// @distractor 3 -3 -1
// @distractor 2 -2 -2
// @distractor 3 -2 -2
// @explain    Math.round sends a half towards positive infinity, not away from zero. So 2.5 becomes 3, -2.5 becomes -2 and -1.5 becomes -1.
console.log(Math.round(2.5), Math.round(-2.5), Math.round(-1.5));
