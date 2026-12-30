// @title      Minus one
// @difficulty 3
// @tags       arrays, objects
// @distractor 9 3
// @distractor undefined 3
// @distractor 9 4
// @explain    arr[-1] = 9 does not touch the last item. It adds a property called "-1", which does not count towards length. at(-1) really is the last item.
const arr = [1, 2, 3];
arr[-1] = 9;
console.log(arr.at(-1), arr.length);
