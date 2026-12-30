// @title      Two equals signs
// @difficulty 5
// @tags       objects, evaluation order
// @distractor 2 2
// @distractor undefined undefined
// @distractor 2 undefined
// @explain    a.x is worked out first and still points at the old object. Then a moves to the new object, and that new object is stored in the old one's x. So a.x is undefined and b.x.n is 2.
let a = { n: 1 };
const b = a;
a.x = a = { n: 2 };
console.log(a.x, b.x.n);
