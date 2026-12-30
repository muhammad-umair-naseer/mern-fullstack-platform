// @title      What never runs
// @difficulty 3
// @tags       operators, optional chaining
// @distractor undefined 1
// @distractor null 0
// @distractor null 1
// @explain    When the part before ?. is null, everything after it is skipped, including the i++ in the brackets. The result is undefined.
let i = 0;
const list = null;
console.log(list?.[i++], i);
