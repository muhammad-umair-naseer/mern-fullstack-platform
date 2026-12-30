# @title      Equal, but not hashable
# @difficulty 5
# @tags       classes, hashing
# @distractor 1
# @distractor 2
# @distractor AttributeError
# @explain    A class that defines __eq__ and no __hash__ loses its default hash. Its objects cannot go into a set or be a dict key.
class P:
    def __eq__(self, other):
        return True

try:
    print(len({P(), P()}))
except Exception as e:
    print(type(e).__name__)
