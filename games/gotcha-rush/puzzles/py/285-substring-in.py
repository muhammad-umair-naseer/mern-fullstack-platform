# @title      In or not in
# @difficulty 1
# @tags       strings
# @distractor False True False
# @distractor True True True
# @distractor False False True
# @explain    in looks for one unbroken piece of text. "ac" is not together inside "abc". The empty string is inside every string.
print("" in "abc", "bc" in "abc", "ac" in "abc")
