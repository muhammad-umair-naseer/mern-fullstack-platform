// @title      How many arguments?
// @difficulty 3
// @tags       functions
// @distractor 3 1
// @distractor 2 0
// @distractor 3 0
// @explain    A function's length counts the parameters before the first default value, and never counts a rest parameter.
const f = (a, b = 1, c) => {};
const g = (...all) => {};
console.log(f.length, g.length);
