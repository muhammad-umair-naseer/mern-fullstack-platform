// @title      A plus in front
// @difficulty 3
// @tags       coercion, numbers
// @distractor 0 0 5 0
// @distractor NaN NaN 5 0
// @distractor 0 NaN NaN NaN
// @explain    Unary plus converts to a number. An empty array becomes "" and then 0, an object becomes "[object Object]" and then NaN, [5] becomes "5" and then 5, and null is 0.
console.log(+[], +{}, +[5], +null);
