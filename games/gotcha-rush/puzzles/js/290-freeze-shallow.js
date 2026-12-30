// @title      Frozen solid?
// @difficulty 2
// @tags       objects, immutability
// @distractor 1 1
// @distractor 2 2
// @distractor 2 1
// @explain    Object.freeze only freezes the top level. Writing user.age is silently ignored here, but the nested object is still free to change.
const user = Object.freeze({ age: 1, pet: { age: 1 } });
user.age = 2;
user.pet.age = 2;
console.log(user.age, user.pet.age);
