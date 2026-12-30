# @title      An empty cart
# @difficulty 3
# @tags       classes, truthiness
# @distractor True
# @distractor None
# @distractor TypeError
# @explain    An object with a __len__ method counts as false when its length is 0, just like an empty list.
class Cart:
    def __len__(self):
        return 0

print(bool(Cart()))
