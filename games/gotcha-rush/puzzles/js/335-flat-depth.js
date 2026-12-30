// @title      How flat is flat?
// @difficulty 2
// @tags       arrays
// @distractor 4
// @distractor 2
// @distractor 1
// @explain    flat() removes one level by default. The result is [1, 2, [3, [4]]], which has three items.
console.log([1, [2, [3, [4]]]].flat().length);
