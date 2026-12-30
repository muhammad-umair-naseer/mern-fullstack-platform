# @title      Equals in a string
# @difficulty 3
# @tags       strings, formatting
# @distractor 5
# @distractor 5=5
# @distractor a + b=a + b
# @explain    An = at the end of an f-string expression prints the expression just as you typed it, then the equals sign, then the value.
a = 2
b = 3
print(f"{a + b=}")
