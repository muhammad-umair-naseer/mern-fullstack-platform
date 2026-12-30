// @title      finally has no say
// @difficulty 4
// @tags       async, promises
// @distractor 2
// @distractor undefined
// @distractor 1\n2
// @explain    A promise's finally cannot change the value. Whatever it returns is thrown away, and 1 passes straight through.
Promise.resolve(1)
  .finally(() => 2)
  .then((v) => console.log(v));
