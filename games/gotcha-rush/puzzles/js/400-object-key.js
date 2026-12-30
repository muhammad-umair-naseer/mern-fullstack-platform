// @title      Objects as keys
// @difficulty 4
// @tags       objects, coercion
// @distractor cat
// @distractor undefined
// @distractor cat dog
// @explain    Object keys are strings. Both objects turn into "[object Object]", so the second write overwrites the first.
const a = { id: 1 };
const b = { id: 2 };
const names = {};
names[a] = "cat";
names[b] = "dog";
console.log(names[a]);
