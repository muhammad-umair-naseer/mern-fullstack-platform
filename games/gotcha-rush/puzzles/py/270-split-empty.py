# @title      Splitting nothing
# @difficulty 3
# @tags       strings
# @distractor 0 0
# @distractor 1 1
# @distractor 1 0
# @explain    split() with no separator returns no words for an empty string. With a separator there is always at least one piece, even an empty one.
print(len("".split()), len("".split(",")))
