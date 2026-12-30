// @title      Null meets zero
// @difficulty 3
// @tags       equality, coercion
// @distractor false false false
// @distractor true false true
// @distractor false true false
// @explain    < and >= turn null into 0, so 0 >= 0 is true. == has its own rule: null equals only null and undefined, never 0.
console.log(null >= 0, null > 0, null == 0);
