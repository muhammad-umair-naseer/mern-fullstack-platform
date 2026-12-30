// @title      The true False
// @difficulty 3
// @tags       objects, truthiness
// @distractor no\nfalse
// @distractor yes\ntrue
// @distractor no\ntrue
// @explain    new Boolean(false) is an object, and every object is truthy. Comparing it with == unwraps it, so it does equal false.
const b = new Boolean(false);
console.log(b ? "yes" : "no");
console.log(b == false ? "false" : "true");
