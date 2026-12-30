// @title      A function remembers
// @difficulty 1
// @tags       closures
// @distractor 1
// @distractor undefined
// @distractor 3
// @explain    The function keeps hold of the variable, not the value it had when the function was made. It reads x when it is called.
let x = 1;
const show = () => x;
x = 2;
console.log(show());
