// @title      The value that got away
// @difficulty 4
// @tags       generators
// @distractor 1,2,3
// @distractor 3
// @distractor 1,2,undefined
// @explain    Spreading a generator collects what it yields. The value it returns comes with done: true, and the spread ignores that one.
function* g() {
  yield 1;
  yield 2;
  return 3;
}
console.log([...g()].join());
