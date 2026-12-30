// @title      A lonely return
// @difficulty 2
// @tags       functions, syntax
// @distractor 42
// @distractor null
// @distractor SyntaxError
// @explain    JavaScript inserts a semicolon right after return when the line ends there. The function returns undefined and the 42 is never reached.
function answer() {
  return
    42;
}
console.log(answer());
