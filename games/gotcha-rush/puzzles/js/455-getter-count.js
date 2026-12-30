// @title      A property with a memory
// @difficulty 3
// @tags       objects, getters
// @distractor 2
// @distractor 1
// @distractor 11
// @explain    The getter runs on every read. The first read gives 1 and the second gives 2, so the sum is 3.
let n = 0;
const o = { get x() { return ++n; } };
console.log(o.x + o.x);
