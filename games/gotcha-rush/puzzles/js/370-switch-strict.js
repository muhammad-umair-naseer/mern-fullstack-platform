// @title      Switching on a string
// @difficulty 2
// @tags       control flow, equality
// @distractor one
// @distractor one\nother
// @distractor undefined
// @explain    switch compares with ===, so the string "1" does not match the number 1 and default runs.
switch ("1") {
  case 1:
    console.log("one");
    break;
  default:
    console.log("other");
}
