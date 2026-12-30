// @title      splice or slice
// @difficulty 2
// @tags       arrays, mutation
// @distractor [2,3] [1,2,3,4]
// @distractor [2,3] [1,4]
// @distractor [3] [1,2,3,4]
// @explain    slice(1, 3) copies from index 1 up to 3 and leaves the array alone. splice(1, 3) removes three items starting at index 1, so only 1 is left.
const a = [1, 2, 3, 4];
const part = a.slice(1, 3);
a.splice(1, 3);
console.log(JSON.stringify(part), JSON.stringify(a));
