# @title      Both at once
# @difficulty 2
# @tags       assignment
# @distractor 2 4
# @distractor 3 3
# @distractor 2 2
# @explain    The whole right side is worked out first, with the old values. a gets 2 and b gets 1 + 2.
a, b = 1, 2
a, b = b, a + b
print(a, b)
