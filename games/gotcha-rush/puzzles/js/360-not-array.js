// @title      An array against itself
// @difficulty 4
// @tags       equality, coercion
// @distractor false false
// @distractor true true
// @distractor false true
// @explain    ![] is false, so the first check becomes "" == false and then 0 == 0, which is true. The second compares two different objects, which is false.
console.log([] == ![], [] == []);
