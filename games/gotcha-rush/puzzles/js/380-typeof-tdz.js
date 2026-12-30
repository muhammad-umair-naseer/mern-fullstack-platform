// @title      Is typeof always safe?
// @difficulty 4
// @tags       scope, hoisting
// @distractor undefined\nundefined
// @distractor ReferenceError\nReferenceError
// @distractor undefined\nnumber
// @explain    typeof is safe for a name that does not exist at all. But y does exist in this block: until its let line runs it cannot be touched, not even by typeof.
console.log(typeof nothing);
try {
  console.log(typeof y);
  let y = 1;
} catch (e) {
  console.log(e.name);
}
