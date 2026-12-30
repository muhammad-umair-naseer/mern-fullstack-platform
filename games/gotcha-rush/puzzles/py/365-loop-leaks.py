# @title      After the loop
# @difficulty 1
# @tags       scope, loops
# @distractor 3
# @distractor NameError
# @distractor 0
# @explain    A for loop does not make its own scope. i is still there afterwards, holding the last value it had.
for i in range(3):
    pass
print(i)
