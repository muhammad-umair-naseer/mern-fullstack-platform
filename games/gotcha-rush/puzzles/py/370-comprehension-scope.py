# @title      x marks the spot
# @difficulty 2
# @tags       scope, comprehensions
# @distractor 2
# @distractor 3
# @distractor NameError
# @explain    Unlike a for loop, a comprehension keeps its variable to itself. The outer x is not touched.
x = 5
squares = [x * x for x in range(3)]
print(x)
