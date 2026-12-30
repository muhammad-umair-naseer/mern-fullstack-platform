// @title      Too early to ask
// @difficulty 5
// @tags       classes, inheritance
// @distractor Bea
// @distractor null
// @distractor ReferenceError
// @explain    The parent constructor runs first and calls the child's hello. The child's own fields are only filled in after super() finishes, so name is still undefined.
class Person {
  constructor() { this.hello(); }
  hello() { console.log("hi"); }
}
class Bea extends Person {
  name = "Bea";
  hello() { console.log(this.name); }
}
new Bea();
