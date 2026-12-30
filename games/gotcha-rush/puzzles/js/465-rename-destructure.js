// @title      Which name exists?
// @difficulty 2
// @tags       destructuring
// @distractor undefined string
// @distractor string string
// @distractor undefined undefined
// @explain    The word after the colon is the new variable. who gets "Ada", and no variable called name is ever made.
const { name: who } = { name: "Ada" };
console.log(typeof who, typeof name);
