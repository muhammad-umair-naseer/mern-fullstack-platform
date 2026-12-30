// @title      Tests on an empty list
// @difficulty 2
// @tags       arrays, logic
// @distractor false false
// @distractor true true
// @distractor false true
// @explain    With nothing to fail the test, every is true. With nothing to pass it, some is false.
console.log([].every((x) => x > 0), [].some((x) => x > 0));
