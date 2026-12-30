// @title      Joining lists
// @difficulty 2
// @tags       arrays
// @distractor 4 [1,2,3,4]
// @distractor 3 [1,[2],[3,4]]
// @distractor 4 [1,2,[3],[4]]
// @explain    concat opens up each array you pass, but only one level. [2] adds 2, and [[3, 4]] adds the inner [3, 4] as a single item.
const r = [1].concat([2], [[3, 4]]);
console.log(r.length, JSON.stringify(r));
