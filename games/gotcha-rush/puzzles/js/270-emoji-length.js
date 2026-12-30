// @title      How long is a smile?
// @difficulty 3
// @tags       strings, unicode
// @distractor 1 1
// @distractor 2 2
// @distractor 4 1
// @explain    .length counts UTF-16 units and this emoji takes two. Spreading a string walks whole characters, so it counts one.
const s = "😀";
console.log(s.length, [...s].length);
