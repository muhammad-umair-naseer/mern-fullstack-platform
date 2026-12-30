// @title      An array as text
// @difficulty 3
// @tags       arrays, strings
// @distractor [1,[2,[3]]] [null,undefined,4]
// @distractor 1,2,3 null,undefined,4
// @distractor 1,[2,[3]] ,,4
// @explain    Turning an array into a string joins the items with commas at every depth, so the brackets vanish. null and undefined become empty text.
console.log(String([1, [2, [3]]]), String([null, undefined, 4]));
