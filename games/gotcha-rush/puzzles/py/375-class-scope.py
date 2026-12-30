# @title      Which x does it see?
# @difficulty 5
# @tags       scope, classes
# @distractor 2
# @distractor NameError
# @distractor 1 2
# @explain    Names set in a class body are not visible inside its methods. show finds the global x. It would need self.x to get 2.
x = 1

class A:
    x = 2
    def show(self):
        return x

print(A().show())
