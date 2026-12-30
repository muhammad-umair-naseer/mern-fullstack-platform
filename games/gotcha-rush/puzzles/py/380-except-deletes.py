# @title      The error that vanishes
# @difficulty 5
# @tags       scope, exceptions
# @distractor 1
# @distractor None
# @distractor ValueError
# @explain    When an except block ends, Python deletes the name after "as". e is gone after that, even though it was set before.
e = 1
try:
    raise ValueError()
except ValueError as e:
    pass
try:
    print(e)
except NameError:
    print("gone")
