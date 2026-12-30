// @title      Unpacking with defaults
// @difficulty 2
// @tags       destructuring, defaults
// @distractor 1 1
// @distractor null null
// @distractor 1 null
// @explain    Defaults only step in for undefined. a is null, which is a real value, so it stays. b is missing, so it gets 1.
const { a = 1, b = 1 } = { a: null };
console.log(a, b);
