// @title      Two ways to read "8px"
// @difficulty 2
// @tags       numbers, parsing
// @distractor 8 8 0
// @distractor NaN NaN 0
// @distractor 8 NaN NaN
// @explain    parseInt reads digits until something else appears, so "8px" gives 8. Number wants the whole string to be a number, so "8px" is NaN, but an empty string counts as 0.
console.log(parseInt("8px"), Number("8px"), Number(""));
