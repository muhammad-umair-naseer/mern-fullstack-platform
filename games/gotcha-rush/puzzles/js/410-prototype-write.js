// @title      Borrowed, then owned
// @difficulty 3
// @tags       objects, prototypes
// @distractor 2 2
// @distractor 1 1
// @distractor 2 1
// @explain    child.x++ reads 1 from the prototype and writes 2 onto child itself. base is not touched.
const base = { x: 1 };
const child = Object.create(base);
child.x++;
console.log(base.x, child.x);
