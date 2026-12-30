// @title      Defaults that count
// @difficulty 3
// @tags       functions, defaults
// @distractor 0 5 0
// @distractor 0 5 2
// @distractor 1 5 2
// @explain    A default value is evaluated only when it is needed, and again on every such call. The second call passes 5, so n does not move.
let n = 0;
const next = (x = n++) => x;
console.log(next(), next(5), next());
