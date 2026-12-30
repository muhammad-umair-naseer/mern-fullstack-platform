// @title      One and "1"
// @difficulty 2
// @tags       objects, maps
// @distractor 2 2
// @distractor 1 1
// @distractor 1 2
// @explain    A Map keeps the number 1 and the string "1" as two keys. An object turns every key into a string, so the second write replaces the first.
const m = new Map([[1, "a"], ["1", "b"]]);
const o = { [1]: "a", ["1"]: "b" };
console.log(m.size, Object.keys(o).length);
