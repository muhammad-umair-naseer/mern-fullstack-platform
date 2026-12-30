# @title      strip takes letters
# @difficulty 4
# @tags       strings
# @distractor mocha
# @distractor mocha.com
# @distractor cha
# @explain    strip does not look for the text ".com". It removes any of those four characters from both ends, so it eats m, o and c from the front too and stops at the h.
print("mocha.com".strip(".com"))
