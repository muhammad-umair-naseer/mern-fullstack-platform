// @title      Borrowed, never owned
// @difficulty 4
// @tags       objects, prototypes
// @distractor 0 1
// @distractor 1 0
// @distractor 0 0
// @explain    push does not assign to child.items, it changes the array that both objects can see through the prototype.
const base = { items: [] };
const child = Object.create(base);
child.items.push("new");
console.log(base.items.length, child.items.length);
