# @title      Not equal, but in there
# @difficulty 5
# @tags       floats, equality
# @distractor False False
# @distractor True True
# @distractor True False
# @explain    nan is never equal to anything, itself included. But in checks "is it the same object?" before it checks for equality, so it finds it.
n = float("nan")
print(n == n, n in [n])
