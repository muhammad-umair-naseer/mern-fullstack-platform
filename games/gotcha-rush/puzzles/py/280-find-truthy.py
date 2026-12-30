# @title      Found at zero
# @difficulty 3
# @tags       strings, truthiness
# @distractor yes\nyes
# @distractor yes\nno
# @distractor no\nno
# @explain    find returns a position. "a" is at position 0, which counts as false. A letter that is missing gives -1, which counts as true.
print("yes" if "abc".find("a") else "no")
print("yes" if "abc".find("z") else "no")
