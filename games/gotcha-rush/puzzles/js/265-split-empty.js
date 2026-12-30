// @title      Splitting nothing
// @difficulty 3
// @tags       strings, arrays
// @distractor 0 0
// @distractor 1 1
// @distractor 0 1
// @explain    Splitting "" on a separator it does not contain gives [""], one empty string. Splitting on "" gives one item per character, and there are none.
console.log("".split(",").length, "".split("").length);
