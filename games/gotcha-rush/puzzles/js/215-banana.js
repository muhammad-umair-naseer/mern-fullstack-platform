// @title      Fruit from letters
// @difficulty 1
// @tags       coercion, strings
// @distractor banana
// @distractor ba+aa
// @distractor baNaN
// @explain    The + before "a" is a unary plus: it tries to turn "a" into a number and gets NaN. Glued into the string that spells baNaNa.
console.log("b" + "a" + +"a" + "a");
