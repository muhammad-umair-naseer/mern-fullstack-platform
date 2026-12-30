# @title      When does else run?
# @difficulty 2
# @tags       exceptions, control flow
# @distractor try\nfinally
# @distractor try\nfinally\nelse
# @distractor else\nfinally
# @explain    else runs when the try block had no error, and finally runs in every case, at the very end.
try:
    print("try")
except ValueError:
    print("except")
else:
    print("else")
finally:
    print("finally")
