// @title      forEach does not wait
// @difficulty 3
// @tags       async, arrays
// @distractor 1\n2\ndone
// @distractor done
// @distractor 1\ndone\n2
// @explain    forEach starts each async function and ignores the promises it gets back. "done" prints before any of them continues.
[1, 2].forEach(async (n) => {
  await null;
  console.log(n);
});
console.log("done");
