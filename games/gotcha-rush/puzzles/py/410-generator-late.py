# @title      Now and later
# @difficulty 5
# @tags       generators, evaluation order
# @distractor [1, 2, 3]
# @distractor [2, 3]
# @distractor []
# @explain    A generator expression fixes its first list at once, but checks the if only when it is used. It walks the old list and tests against the new one, and only 3 is in both.
a = [1, 2, 3]
g = (n for n in a if n in a)
a = [3, 4]
print(list(g))
