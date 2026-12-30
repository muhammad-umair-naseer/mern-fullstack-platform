// @title      Two variables called x
// @difficulty 3
// @tags       scope, hoisting
// @distractor 2
// @distractor undefined
// @distractor ReferenceError
// @explain    var x inside the function is hoisted to its top, so x = 2 changes the local x. The outer x stays 1.
var x = 1;
function change() {
  x = 2;
  var x;
}
change();
console.log(x);
