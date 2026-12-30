// @title      Raw letters
// @difficulty 3
// @tags       strings, templates
// @distractor 3 3
// @distractor 4 4
// @distractor 3 5
// @explain    In a normal template \n is one newline character, so the length is 3. String.raw keeps the backslash and the n as two characters.
console.log(`a\nb`.length, String.raw`a\nb`.length);
