# @title      Is True a number?
# @difficulty 2
# @tags       types, booleans
# @distractor True True
# @distractor False False
# @distractor False True
# @explain    bool is a kind of int, so isinstance says yes. type() gives the exact type, which is bool.
print(isinstance(True, int), type(True) == int)
