// @title      A sorted copy?
// @difficulty 2
// @tags       arrays, mutation
// @distractor [3,1,2] [1,2,3]
// @distractor [1,2,3] [3,1,2]
// @distractor [3,1,2] [3,1,2]
// @explain    sort sorts the array itself and returns that same array. a and b are two names for one array.
const a = [3, 1, 2];
const b = a.sort();
console.log(JSON.stringify(a), JSON.stringify(b));
