// @title      Who gets the last word?
// @difficulty 3
// @tags       exceptions, functions
// @distractor try
// @distractor try\nfinally
// @distractor undefined
// @explain    A return inside finally replaces the return that was already on its way out of try.
function f() {
  try {
    return "try";
  } finally {
    return "finally";
  }
}
console.log(f());
