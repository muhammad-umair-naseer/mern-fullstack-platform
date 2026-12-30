# @title      Two checks in a row
# @difficulty 5
# @tags       operators, comparison
# @distractor True True
# @distractor False False
# @distractor True False
# @explain    in and == are both comparisons, so they chain like a < b < c. The first line means (1 in [1]) and ([1] == True), and a list is not True.
print(1 in [1] == True, (1 in [1]) == True)
