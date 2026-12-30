// @title      The regex that forgets
// @difficulty 4
// @tags       regex, state
// @distractor true true
// @distractor false false
// @distractor false true
// @explain    A regex with the g flag remembers where its last match ended. The second test starts from there, finds nothing and returns false.
const re = /a/g;
console.log(re.test("a"), re.test("a"));
