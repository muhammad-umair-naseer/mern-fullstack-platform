# @title      Hidden in plain sight
# @difficulty 4
# @tags       classes
# @distractor True True
# @distractor False False
# @distractor True False
# @explain    A name with two leading underscores is quietly renamed inside the class. __pin becomes _Card__pin.
class Card:
    def __init__(self):
        self.__pin = 1

c = Card()
print(hasattr(c, "__pin"), hasattr(c, "_Card__pin"))
