"""Source of truth for the Integrals Daily problem set.

Each problem has:
  level   1 High school, 2 AP & A-level, 3 Calculus I-II, 4 Advanced
  topic   short technique label
  q       LaTeX of the integral (display math)
  prompt  one-line instruction
  steps   list of (title, body); body may contain $inline$ and $$display$$ math
  answer  LaTeX of the final answer
  check   machine check used by tools/verify.py
          ("ind", integrand, antiderivative, (lo, hi))  -> F' == f at sample points in (lo, hi)
          ("def", integrand, a, b, value)                -> numeric integral == value
          ("num", mpmath_expression, value)              -> custom numeric check
"""

LEVELS = {
    1: "High school",
    2: "AP & A-level",
    3: "Calculus I–II",
    4: "Advanced",
}

E = "Evaluate the integral."
F = "Find the antiderivative."

P = []


def p(level, topic, q, steps, answer, check, prompt=None):
    P.append(dict(level=level, topic=topic, q=q, prompt=prompt or (F if check[0] == "ind" else E),
                  steps=steps, answer=answer, check=check))


# ---------------------------------------------------------------- Level 1
p(1, "Power rule", r"\int 3x^2\,dx", [
    ("Recall the power rule", r"$\int x^n\,dx = \dfrac{x^{n+1}}{n+1} + C$ for $n \neq -1$."),
    ("Apply it", r"$3 \cdot \dfrac{x^3}{3} = x^3$"),
], r"x^3 + C", ("ind", "3*x**2", "x**3", (-3, 3)))

p(1, "Polynomials", r"\int \left(4x^3 - 2x + 5\right)dx", [
    ("Integrate term by term", r"The integral of a sum is the sum of the integrals."),
    ("Power rule on each term", r"$\int 4x^3\,dx = x^4,\quad \int 2x\,dx = x^2,\quad \int 5\,dx = 5x$"),
    ("Combine", r"$x^4 - x^2 + 5x + C$"),
], r"x^4 - x^2 + 5x + C", ("ind", "4*x**3-2*x+5", "x**4-x**2+5*x", (-3, 3)))

p(1, "Fractional powers", r"\int \sqrt{x}\,dx", [
    ("Rewrite as a power", r"$\sqrt{x} = x^{1/2}$"),
    ("Power rule", r"$\dfrac{x^{3/2}}{3/2} = \dfrac{2}{3}x^{3/2}$"),
], r"\tfrac{2}{3}x^{3/2} + C", ("ind", "sqrt(x)", "2*x**Rational(3,2)/3", (0.1, 5)))

p(1, "Negative powers", r"\int \frac{1}{x^3}\,dx", [
    ("Rewrite as a power", r"$\dfrac{1}{x^3} = x^{-3}$"),
    ("Power rule", r"$\dfrac{x^{-2}}{-2} = -\dfrac{1}{2x^2}$"),
], r"-\dfrac{1}{2x^2} + C", ("ind", "x**-3", "-1/(2*x**2)", (0.2, 5)))

p(1, "Definite integrals", r"\int_0^2 x^2\,dx", [
    ("Find an antiderivative", r"$\int x^2\,dx = \dfrac{x^3}{3}$"),
    ("Evaluate at the limits", r"$\dfrac{2^3}{3} - \dfrac{0^3}{3} = \dfrac{8}{3}$"),
], r"\dfrac{8}{3}", ("def", "x**2", "0", "2", "Rational(8,3)"))

p(1, "Expand first", r"\int (x+1)^2\,dx", [
    ("Expand the square", r"$(x+1)^2 = x^2 + 2x + 1$"),
    ("Integrate term by term", r"$\dfrac{x^3}{3} + x^2 + x + C$"),
], r"\dfrac{x^3}{3} + x^2 + x + C", ("ind", "(x+1)**2", "x**3/3+x**2+x", (-3, 3)))

p(1, "Exponentials", r"\int \left(2e^x + 3\right)dx", [
    ("Remember", r"$e^x$ is its own derivative, so $\int e^x\,dx = e^x$."),
    ("Integrate term by term", r"$2e^x + 3x + C$"),
], r"2e^x + 3x + C", ("ind", "2*exp(x)+3", "2*exp(x)+3*x", (-3, 3)))

p(1, "The 1/x rule", r"\int \frac{5}{x}\,dx", [
    ("Pull out the constant", r"$5\int \dfrac{1}{x}\,dx$"),
    ("Use the log rule", r"$\int \dfrac{1}{x}\,dx = \ln|x|$, so the answer is $5\ln|x| + C$."),
], r"5\ln|x| + C", ("ind", "5/x", "5*log(x)", (0.2, 5)))

p(1, "Trig basics", r"\int_0^{\pi/2} \cos x\,dx", [
    ("Antiderivative", r"$\int \cos x\,dx = \sin x$"),
    ("Evaluate", r"$\sin\dfrac{\pi}{2} - \sin 0 = 1 - 0 = 1$"),
], r"1", ("def", "cos(x)", "0", "pi/2", "1"))

p(1, "Trig basics", r"\int \left(\sin x + \cos x\right)dx", [
    ("Know the pair", r"$\int \sin x\,dx = -\cos x$ and $\int \cos x\,dx = \sin x$"),
    ("Combine", r"$-\cos x + \sin x + C$"),
], r"\sin x - \cos x + C", ("ind", "sin(x)+cos(x)", "sin(x)-cos(x)", (-3, 3)))

p(1, "Definite integrals", r"\int_1^4 (2x - 1)\,dx", [
    ("Antiderivative", r"$x^2 - x$"),
    ("Evaluate at the limits", r"$(16 - 4) - (1 - 1) = 12$"),
], r"12", ("def", "2*x-1", "1", "4", "12"))

p(1, "Split the fraction", r"\int \frac{x^2 + 1}{x}\,dx", [
    ("Divide each term by x", r"$\dfrac{x^2+1}{x} = x + \dfrac{1}{x}$"),
    ("Integrate each piece", r"$\dfrac{x^2}{2} + \ln|x| + C$"),
], r"\dfrac{x^2}{2} + \ln|x| + C", ("ind", "(x**2+1)/x", "x**2/2+log(x)", (0.2, 5)))

p(1, "Expand first", r"\int x(x - 3)\,dx", [
    ("Multiply out", r"$x(x-3) = x^2 - 3x$"),
    ("Integrate", r"$\dfrac{x^3}{3} - \dfrac{3x^2}{2} + C$"),
], r"\dfrac{x^3}{3} - \dfrac{3x^2}{2} + C", ("ind", "x*(x-3)", "x**3/3-3*x**2/2", (-3, 3)))

p(1, "Symmetry", r"\int_{-1}^{1} \left(x^3 + 1\right)dx", [
    ("Spot the odd part", r"$x^3$ is odd, so its integral over $[-1, 1]$ is $0$."),
    ("What is left", r"$\int_{-1}^{1} 1\,dx = 2$"),
], r"2", ("def", "x**3+1", "-1", "1", "2"))

p(1, "Area under a curve", r"\int_{-2}^{2} \left(4 - x^2\right)dx", [
    ("Antiderivative", r"$4x - \dfrac{x^3}{3}$"),
    ("Evaluate", r"$\left(8 - \dfrac{8}{3}\right) - \left(-8 + \dfrac{8}{3}\right) = 16 - \dfrac{16}{3} = \dfrac{32}{3}$"),
], r"\dfrac{32}{3}", ("def", "4-x**2", "-2", "2", "Rational(32,3)"),
  prompt="Find the area under y = 4 − x² above the x-axis.")

p(1, "Fractional powers", r"\int \frac{1}{\sqrt{x}}\,dx", [
    ("Rewrite as a power", r"$\dfrac{1}{\sqrt{x}} = x^{-1/2}$"),
    ("Power rule", r"$\dfrac{x^{1/2}}{1/2} = 2\sqrt{x}$"),
], r"2\sqrt{x} + C", ("ind", "1/sqrt(x)", "2*sqrt(x)", (0.2, 5)))

# ---------------------------------------------------------------- Level 2
p(2, "u-substitution", r"\int 2x\left(x^2 + 1\right)^5 dx", [
    ("Choose u", r"Let $u = x^2 + 1$, so $du = 2x\,dx$."),
    ("Substitute", r"$\int u^5\,du = \dfrac{u^6}{6}$"),
    ("Back to x", r"$\dfrac{(x^2+1)^6}{6} + C$"),
], r"\dfrac{(x^2+1)^6}{6} + C", ("ind", "2*x*(x**2+1)**5", "(x**2+1)**6/6", (-2, 2)))

p(2, "Linear substitution", r"\int \cos(3x)\,dx", [
    ("Inner function", r"Let $u = 3x$, so $dx = \dfrac{du}{3}$."),
    ("Integrate", r"$\dfrac{1}{3}\int \cos u\,du = \dfrac{1}{3}\sin u$"),
    ("Back to x", r"$\dfrac{1}{3}\sin(3x) + C$"),
], r"\tfrac{1}{3}\sin(3x) + C", ("ind", "cos(3*x)", "sin(3*x)/3", (-3, 3)))

p(2, "Linear substitution", r"\int e^{5x}\,dx", [
    ("Inner function", r"Let $u = 5x$, so $dx = \dfrac{du}{5}$."),
    ("Integrate", r"$\dfrac{1}{5}\int e^u\,du = \dfrac{1}{5}e^{5x} + C$"),
], r"\tfrac{1}{5}e^{5x} + C", ("ind", "exp(5*x)", "exp(5*x)/5", (-1, 1)))

p(2, "Logarithms", r"\int \frac{1}{2x + 1}\,dx", [
    ("Substitute", r"Let $u = 2x + 1$, so $dx = \dfrac{du}{2}$."),
    ("Log rule", r"$\dfrac{1}{2}\int \dfrac{du}{u} = \dfrac{1}{2}\ln|u|$"),
    ("Back to x", r"$\dfrac{1}{2}\ln|2x + 1| + C$"),
], r"\tfrac{1}{2}\ln|2x+1| + C", ("ind", "1/(2*x+1)", "log(2*x+1)/2", (0.1, 5)))

p(2, "u-substitution", r"\int x e^{x^2}\,dx", [
    ("Choose u", r"Let $u = x^2$, so $x\,dx = \dfrac{du}{2}$."),
    ("Integrate", r"$\dfrac{1}{2}\int e^u\,du = \dfrac{1}{2}e^{u}$"),
    ("Back to x", r"$\dfrac{1}{2}e^{x^2} + C$"),
], r"\tfrac{1}{2}e^{x^2} + C", ("ind", "x*exp(x**2)", "exp(x**2)/2", (-1.5, 1.5)))

p(2, "u-substitution", r"\int \sin x \cos x\,dx", [
    ("Choose u", r"Let $u = \sin x$, so $du = \cos x\,dx$."),
    ("Integrate", r"$\int u\,du = \dfrac{u^2}{2}$"),
    ("Back to x", r"$\dfrac{\sin^2 x}{2} + C$ (equivalently $-\tfrac14\cos 2x + C$)"),
], r"\dfrac{\sin^2 x}{2} + C", ("ind", "sin(x)*cos(x)", "sin(x)**2/2", (-3, 3)))

p(2, "Trig integrals", r"\int \tan x\,dx", [
    ("Write as sine over cosine", r"$\tan x = \dfrac{\sin x}{\cos x}$"),
    ("Substitute", r"Let $u = \cos x$, so $du = -\sin x\,dx$: $\;-\int \dfrac{du}{u} = -\ln|u|$"),
    ("Back to x", r"$-\ln|\cos x| + C = \ln|\sec x| + C$"),
], r"\ln|\sec x| + C", ("ind", "tan(x)", "-log(cos(x))", (-1.2, 1.2)))

p(2, "Logarithms", r"\int \frac{x}{x^2 + 4}\,dx", [
    ("Spot the derivative", r"The top is half the derivative of the bottom: $\dfrac{d}{dx}(x^2+4) = 2x$."),
    ("Substitute", r"Let $u = x^2 + 4$: $\;\dfrac{1}{2}\int \dfrac{du}{u} = \dfrac{1}{2}\ln u$"),
    ("Back to x", r"$\dfrac{1}{2}\ln\left(x^2 + 4\right) + C$"),
], r"\tfrac{1}{2}\ln\left(x^2+4\right) + C", ("ind", "x/(x**2+4)", "log(x**2+4)/2", (-3, 3)))

p(2, "Trig integrals", r"\int \sec^2(2x)\,dx", [
    ("Know the derivative", r"$\dfrac{d}{dx}\tan x = \sec^2 x$"),
    ("Adjust for the 2x", r"$\dfrac{1}{2}\tan(2x) + C$"),
], r"\tfrac{1}{2}\tan(2x) + C", ("ind", "1/cos(2*x)**2", "tan(2*x)/2", (-0.7, 0.7)))

p(2, "Definite substitution", r"\int_0^1 x\sqrt{1 - x^2}\,dx", [
    ("Choose u", r"Let $u = 1 - x^2$, so $x\,dx = -\dfrac{du}{2}$. When $x = 0$, $u = 1$; when $x = 1$, $u = 0$."),
    ("Rewrite", r"$-\dfrac{1}{2}\int_1^0 u^{1/2}\,du = \dfrac{1}{2}\int_0^1 u^{1/2}\,du$"),
    ("Evaluate", r"$\dfrac{1}{2}\cdot\dfrac{2}{3}u^{3/2}\Big|_0^1 = \dfrac{1}{3}$"),
], r"\dfrac{1}{3}", ("def", "x*sqrt(1-x**2)", "0", "1", "Rational(1,3)"))

p(2, "u-substitution", r"\int \frac{\ln x}{x}\,dx", [
    ("Choose u", r"Let $u = \ln x$, so $du = \dfrac{dx}{x}$."),
    ("Integrate", r"$\int u\,du = \dfrac{u^2}{2}$"),
    ("Back to x", r"$\dfrac{(\ln x)^2}{2} + C$"),
], r"\dfrac{(\ln x)^2}{2} + C", ("ind", "log(x)/x", "log(x)**2/2", (0.2, 5)))

p(2, "Double-angle identity", r"\int \sin^2 x\,dx", [
    ("Use the identity", r"$\sin^2 x = \dfrac{1 - \cos 2x}{2}$"),
    ("Integrate", r"$\dfrac{x}{2} - \dfrac{\sin 2x}{4} + C$"),
], r"\dfrac{x}{2} - \dfrac{\sin 2x}{4} + C", ("ind", "sin(x)**2", "x/2-sin(2*x)/4", (-3, 3)))

p(2, "Inverse trig", r"\int \frac{1}{1 + x^2}\,dx", [
    ("Recognise the derivative", r"$\dfrac{d}{dx}\arctan x = \dfrac{1}{1+x^2}$"),
    ("So", r"$\arctan x + C$"),
], r"\arctan x + C", ("ind", "1/(1+x**2)", "atan(x)", (-3, 3)))

p(2, "Inverse trig", r"\int_0^{1/2} \frac{1}{\sqrt{1 - x^2}}\,dx", [
    ("Recognise the derivative", r"$\dfrac{d}{dx}\arcsin x = \dfrac{1}{\sqrt{1-x^2}}$"),
    ("Evaluate", r"$\arcsin\dfrac{1}{2} - \arcsin 0 = \dfrac{\pi}{6}$"),
], r"\dfrac{\pi}{6}", ("def", "1/sqrt(1-x**2)", "0", "Rational(1,2)", "pi/6"))

p(2, "Area between curves", r"\int_0^1 \left(x - x^2\right)dx", [
    ("Find where they meet", r"$x = x^2$ at $x = 0$ and $x = 1$. On $(0,1)$, $x$ is above $x^2$."),
    ("Integrate top minus bottom", r"$\dfrac{x^2}{2} - \dfrac{x^3}{3}\Big|_0^1 = \dfrac{1}{2} - \dfrac{1}{3} = \dfrac{1}{6}$"),
], r"\dfrac{1}{6}", ("def", "x-x**2", "0", "1", "Rational(1,6)"),
  prompt="Find the area enclosed between y = x and y = x².")

p(2, "Logarithms", r"\int \frac{e^x}{1 + e^x}\,dx", [
    ("Spot the derivative", r"The top is exactly the derivative of the bottom."),
    ("Substitute", r"Let $u = 1 + e^x$: $\;\int \dfrac{du}{u} = \ln u$"),
    ("Back to x", r"$\ln\left(1 + e^x\right) + C$"),
], r"\ln\left(1 + e^x\right) + C", ("ind", "exp(x)/(1+exp(x))", "log(1+exp(x))", (-3, 3)))

# ---------------------------------------------------------------- Level 3
p(3, "Integration by parts", r"\int x e^x\,dx", [
    ("Choose u and dv", r"Let $u = x$ and $dv = e^x\,dx$, so $du = dx$ and $v = e^x$."),
    ("Apply the formula", r"$\int u\,dv = uv - \int v\,du$ gives $x e^x - \int e^x\,dx$."),
    ("Finish", r"$x e^x - e^x + C = e^x(x - 1) + C$"),
], r"e^x(x - 1) + C", ("ind", "x*exp(x)", "exp(x)*(x-1)", (-2, 2)))

p(3, "Integration by parts", r"\int x\cos x\,dx", [
    ("Choose u and dv", r"$u = x,\; dv = \cos x\,dx \;\Rightarrow\; du = dx,\; v = \sin x$"),
    ("Apply the formula", r"$x\sin x - \int \sin x\,dx$"),
    ("Finish", r"$x\sin x + \cos x + C$"),
], r"x\sin x + \cos x + C", ("ind", "x*cos(x)", "x*sin(x)+cos(x)", (-3, 3)))

p(3, "Integration by parts", r"\int \ln x\,dx", [
    ("A hidden dv", r"Write it as $\int \ln x \cdot 1\,dx$ with $u = \ln x,\; dv = dx$."),
    ("Derivatives", r"$du = \dfrac{dx}{x},\; v = x$"),
    ("Apply the formula", r"$x\ln x - \int x\cdot\dfrac{1}{x}\,dx = x\ln x - x + C$"),
], r"x\ln x - x + C", ("ind", "log(x)", "x*log(x)-x", (0.2, 5)))

p(3, "Repeated parts", r"\int x^2 e^x\,dx", [
    ("First round", r"$u = x^2,\; dv = e^x dx$: $\;x^2 e^x - \int 2x e^x\,dx$"),
    ("Second round", r"$\int 2x e^x\,dx = 2(x e^x - e^x)$"),
    ("Combine", r"$x^2 e^x - 2x e^x + 2e^x + C = e^x\left(x^2 - 2x + 2\right) + C$"),
], r"e^x\left(x^2 - 2x + 2\right) + C", ("ind", "x**2*exp(x)", "exp(x)*(x**2-2*x+2)", (-2, 2)))

p(3, "Parts that loop back", r"\int e^x \sin x\,dx", [
    ("First round", r"Call the integral $I$. With $u = \sin x,\; dv = e^x dx$: $\;I = e^x\sin x - \int e^x\cos x\,dx$"),
    ("Second round", r"With $u = \cos x$: $\;\int e^x\cos x\,dx = e^x\cos x + I$"),
    ("Solve for I", r"$I = e^x\sin x - e^x\cos x - I \;\Rightarrow\; 2I = e^x(\sin x - \cos x)$"),
    ("Answer", r"$I = \dfrac{e^x(\sin x - \cos x)}{2} + C$"),
], r"\dfrac{e^x(\sin x - \cos x)}{2} + C", ("ind", "exp(x)*sin(x)", "exp(x)*(sin(x)-cos(x))/2", (-2, 2)))

p(3, "Integration by parts", r"\int \arctan x\,dx", [
    ("Choose u and dv", r"$u = \arctan x,\; dv = dx \;\Rightarrow\; du = \dfrac{dx}{1+x^2},\; v = x$"),
    ("Apply the formula", r"$x\arctan x - \int \dfrac{x}{1+x^2}\,dx$"),
    ("Finish with a substitution", r"$\int \dfrac{x}{1+x^2}\,dx = \dfrac{1}{2}\ln(1+x^2)$, so the answer is $x\arctan x - \dfrac{1}{2}\ln(1+x^2) + C$."),
], r"x\arctan x - \tfrac{1}{2}\ln\left(1+x^2\right) + C", ("ind", "atan(x)", "x*atan(x)-log(1+x**2)/2", (-3, 3)))

p(3, "Trig powers", r"\int \sin^3 x\,dx", [
    ("Peel off one sine", r"$\sin^3 x = \left(1 - \cos^2 x\right)\sin x$"),
    ("Substitute", r"Let $u = \cos x$, $du = -\sin x\,dx$: $\;-\int (1 - u^2)\,du = -u + \dfrac{u^3}{3}$"),
    ("Back to x", r"$-\cos x + \dfrac{\cos^3 x}{3} + C$"),
], r"-\cos x + \dfrac{\cos^3 x}{3} + C", ("ind", "sin(x)**3", "-cos(x)+cos(x)**3/3", (-3, 3)))

p(3, "Trig powers", r"\int \sin^2 x\cos^2 x\,dx", [
    ("Use a double angle", r"$\sin x\cos x = \tfrac12\sin 2x$, so the integrand is $\tfrac14\sin^2 2x$."),
    ("Reduce the power", r"$\sin^2 2x = \dfrac{1 - \cos 4x}{2}$, giving $\dfrac{1}{8}\left(1 - \cos 4x\right)$."),
    ("Integrate", r"$\dfrac{x}{8} - \dfrac{\sin 4x}{32} + C$"),
], r"\dfrac{x}{8} - \dfrac{\sin 4x}{32} + C", ("ind", "sin(x)**2*cos(x)**2", "x/8-sin(4*x)/32", (-3, 3)))

p(3, "Trig powers", r"\int \sec^3 x\,dx", [
    ("Parts", r"$u = \sec x,\; dv = \sec^2 x\,dx \Rightarrow du = \sec x\tan x\,dx,\; v = \tan x$"),
    ("Apply the formula", r"$I = \sec x\tan x - \int \sec x\tan^2 x\,dx$"),
    ("Use tan² = sec² − 1", r"$I = \sec x\tan x - I + \int \sec x\,dx = \sec x \tan x - I + \ln|\sec x + \tan x|$"),
    ("Solve for I", r"$I = \dfrac{1}{2}\left(\sec x\tan x + \ln|\sec x + \tan x|\right) + C$"),
], r"\tfrac{1}{2}\left(\sec x\tan x + \ln|\sec x + \tan x|\right) + C",
  ("ind", "1/cos(x)**3", "(tan(x)/cos(x)+log(1/cos(x)+tan(x)))/2", (-1.2, 1.2)))

p(3, "Partial fractions", r"\int \frac{1}{x^2 - 1}\,dx", [
    ("Factor and split", r"$\dfrac{1}{(x-1)(x+1)} = \dfrac{1/2}{x-1} - \dfrac{1/2}{x+1}$"),
    ("Integrate each piece", r"$\dfrac{1}{2}\ln|x - 1| - \dfrac{1}{2}\ln|x + 1|$"),
    ("Combine", r"$\dfrac{1}{2}\ln\left|\dfrac{x-1}{x+1}\right| + C$"),
], r"\tfrac{1}{2}\ln\left|\dfrac{x-1}{x+1}\right| + C", ("ind", "1/(x**2-1)", "log((x-1)/(x+1))/2", (1.2, 5)))

p(3, "Partial fractions", r"\int \frac{3x + 5}{(x+1)(x+2)}\,dx", [
    ("Set up", r"$\dfrac{3x+5}{(x+1)(x+2)} = \dfrac{A}{x+1} + \dfrac{B}{x+2}$, so $3x + 5 = A(x+2) + B(x+1)$."),
    ("Solve for A and B", r"$x = -1$: $\;2 = A$. $\quad x = -2$: $\;-1 = -B$, so $B = 1$."),
    ("Integrate", r"$2\ln|x + 1| + \ln|x + 2| + C$"),
], r"2\ln|x+1| + \ln|x+2| + C", ("ind", "(3*x+5)/((x+1)*(x+2))", "2*log(x+1)+log(x+2)", (0, 5)))

p(3, "Partial fractions", r"\int \frac{1}{x\left(x^2 + 1\right)}\,dx", [
    ("Set up", r"$\dfrac{1}{x(x^2+1)} = \dfrac{A}{x} + \dfrac{Bx + C}{x^2 + 1}$"),
    ("Solve", r"$1 = A(x^2+1) + (Bx + C)x$. Then $x = 0$ gives $A = 1$; matching $x^2$ gives $B = -1$; matching $x$ gives $C = 0$."),
    ("Integrate", r"$\int \dfrac{dx}{x} - \int \dfrac{x}{x^2+1}\,dx = \ln|x| - \dfrac{1}{2}\ln\left(x^2+1\right) + C$"),
], r"\ln|x| - \tfrac{1}{2}\ln\left(x^2+1\right) + C", ("ind", "1/(x*(x**2+1))", "log(x)-log(x**2+1)/2", (0.2, 5)))

p(3, "Trig substitution", r"\int \sqrt{1 - x^2}\,dx", [
    ("Substitute", r"Let $x = \sin\theta$, $dx = \cos\theta\,d\theta$. Then $\sqrt{1 - x^2} = \cos\theta$."),
    ("Integrate", r"$\int \cos^2\theta\,d\theta = \dfrac{\theta}{2} + \dfrac{\sin 2\theta}{4} = \dfrac{\theta}{2} + \dfrac{\sin\theta\cos\theta}{2}$"),
    ("Back to x", r"$\dfrac{1}{2}\left(x\sqrt{1-x^2} + \arcsin x\right) + C$"),
], r"\tfrac{1}{2}\left(x\sqrt{1-x^2} + \arcsin x\right) + C", ("ind", "sqrt(1-x**2)", "(x*sqrt(1-x**2)+asin(x))/2", (-0.9, 0.9)))

p(3, "Trig substitution", r"\int \frac{1}{x^2\sqrt{x^2 + 4}}\,dx", [
    ("Substitute", r"Let $x = 2\tan\theta$, $dx = 2\sec^2\theta\,d\theta$, $\sqrt{x^2+4} = 2\sec\theta$."),
    ("Simplify", r"$\int \dfrac{2\sec^2\theta}{4\tan^2\theta\cdot 2\sec\theta}\,d\theta = \dfrac{1}{4}\int \dfrac{\cos\theta}{\sin^2\theta}\,d\theta$"),
    ("Integrate", r"$-\dfrac{1}{4\sin\theta}$"),
    ("Back to x", r"From the triangle, $\sin\theta = \dfrac{x}{\sqrt{x^2+4}}$, so the answer is $-\dfrac{\sqrt{x^2+4}}{4x} + C$."),
], r"-\dfrac{\sqrt{x^2+4}}{4x} + C", ("ind", "1/(x**2*sqrt(x**2+4))", "-sqrt(x**2+4)/(4*x)", (0.3, 5)))

p(3, "Completing the square", r"\int \frac{1}{x^2 + 4x + 5}\,dx", [
    ("Complete the square", r"$x^2 + 4x + 5 = (x + 2)^2 + 1$"),
    ("Substitute", r"Let $u = x + 2$: $\;\int \dfrac{du}{u^2 + 1} = \arctan u$"),
    ("Back to x", r"$\arctan(x + 2) + C$"),
], r"\arctan(x+2) + C", ("ind", "1/(x**2+4*x+5)", "atan(x+2)", (-4, 2)))

p(3, "Definite by parts", r"\int_0^{\pi} x\sin x\,dx", [
    ("Parts", r"$u = x,\; dv = \sin x\,dx \Rightarrow v = -\cos x$"),
    ("Antiderivative", r"$-x\cos x + \int \cos x\,dx = -x\cos x + \sin x$"),
    ("Evaluate", r"$(-\pi\cos\pi + \sin\pi) - (0) = \pi$"),
], r"\pi", ("def", "x*sin(x)", "0", "pi", "pi"))

p(3, "Integration by parts", r"\int x^2\ln x\,dx", [
    ("Choose u and dv", r"$u = \ln x,\; dv = x^2 dx \Rightarrow du = \dfrac{dx}{x},\; v = \dfrac{x^3}{3}$"),
    ("Apply the formula", r"$\dfrac{x^3\ln x}{3} - \int \dfrac{x^2}{3}\,dx$"),
    ("Finish", r"$\dfrac{x^3\ln x}{3} - \dfrac{x^3}{9} + C$"),
], r"\dfrac{x^3\ln x}{3} - \dfrac{x^3}{9} + C", ("ind", "x**2*log(x)", "x**3*log(x)/3-x**3/9", (0.2, 4)))

p(3, "Half-angle identity", r"\int \frac{1}{1 + \cos x}\,dx", [
    ("Half-angle identity", r"$1 + \cos x = 2\cos^2\dfrac{x}{2}$"),
    ("Rewrite", r"$\dfrac{1}{2}\int \sec^2\dfrac{x}{2}\,dx$"),
    ("Integrate", r"$\tan\dfrac{x}{2} + C$"),
], r"\tan\dfrac{x}{2} + C", ("ind", "1/(1+cos(x))", "tan(x/2)", (-2.5, 2.5)))

# ---------------------------------------------------------------- Level 4
p(4, "Improper integrals", r"\int_1^{\infty} \frac{1}{x^2}\,dx", [
    ("Write as a limit", r"$\displaystyle\lim_{b\to\infty}\int_1^b x^{-2}\,dx$"),
    ("Integrate", r"$\displaystyle\lim_{b\to\infty}\left[-\frac{1}{x}\right]_1^b = \lim_{b\to\infty}\left(1 - \frac{1}{b}\right)$"),
    ("Take the limit", r"$= 1$"),
], r"1", ("def", "1/x**2", "1", "oo", "1"))

p(4, "Gamma function", r"\int_0^{\infty} x^3 e^{-x}\,dx", [
    ("Recognise Gamma", r"$\Gamma(n) = \int_0^\infty x^{n-1}e^{-x}\,dx$, so this is $\Gamma(4)$."),
    ("Use the factorial", r"$\Gamma(n) = (n-1)!$ for whole $n$, so $\Gamma(4) = 3! = 6$."),
    ("Why it works", r"Each round of parts lowers the power by one: $\int_0^\infty x^n e^{-x}dx = n\int_0^\infty x^{n-1}e^{-x}dx$."),
], r"6", ("def", "x**3*exp(-x)", "0", "oo", "6"))

p(4, "Improper integrals", r"\int_0^1 \ln x\,dx", [
    ("The problem is at 0", r"$\ln x \to -\infty$ as $x \to 0^+$, so write $\displaystyle\lim_{a\to 0^+}\int_a^1 \ln x\,dx$."),
    ("Antiderivative", r"$x\ln x - x$ (by parts)."),
    ("Take the limit", r"$(0 - 1) - \displaystyle\lim_{a\to0^+}(a\ln a - a) = -1 - 0 = -1$, since $a\ln a \to 0$."),
], r"-1", ("def", "log(x)", "0", "1", "-1"))

p(4, "Gaussian integral", r"\int_0^{\infty} e^{-x^2}\,dx", [
    ("Square it", r"Let $I = \int_{-\infty}^{\infty} e^{-x^2}dx$. Then $I^2 = \displaystyle\iint_{\mathbb{R}^2} e^{-(x^2+y^2)}\,dx\,dy$."),
    ("Switch to polar", r"$I^2 = \displaystyle\int_0^{2\pi}\!\!\int_0^\infty e^{-r^2} r\,dr\,d\theta = 2\pi\cdot\frac{1}{2} = \pi$"),
    ("Halve it", r"$I = \sqrt{\pi}$, and by symmetry the integral from $0$ to $\infty$ is $\dfrac{\sqrt{\pi}}{2}$."),
], r"\dfrac{\sqrt{\pi}}{2}", ("def", "exp(-x**2)", "0", "oo", "sqrt(pi)/2"))

p(4, "Improper integrals", r"\int_{-\infty}^{\infty} \frac{1}{1 + x^2}\,dx", [
    ("Antiderivative", r"$\arctan x$"),
    ("Limits at both ends", r"$\displaystyle\lim_{b\to\infty}\arctan b - \lim_{a\to-\infty}\arctan a = \frac{\pi}{2} - \left(-\frac{\pi}{2}\right)$"),
    ("Answer", r"$\pi$"),
], r"\pi", ("def", "1/(1+x**2)", "-oo", "oo", "pi"))

p(4, "Contour integration", r"\int_{-\infty}^{\infty} \frac{\cos x}{1 + x^2}\,dx", [
    ("Go complex", r"It is the real part of $\displaystyle\int_{-\infty}^{\infty}\frac{e^{iz}}{1+z^2}\,dz$. Close the contour with a large upper semicircle, where $e^{iz}$ decays."),
    ("Find the pole inside", r"$1 + z^2 = (z - i)(z + i)$, and only $z = i$ is in the upper half-plane."),
    ("Residue", r"$\operatorname{Res}_{z=i} = \dfrac{e^{i\cdot i}}{2i} = \dfrac{e^{-1}}{2i}$"),
    ("Residue theorem", r"$2\pi i \cdot \dfrac{e^{-1}}{2i} = \dfrac{\pi}{e}$. The arc contributes $0$ as its radius grows."),
], r"\dfrac{\pi}{e}", ("num", "quadosc(lambda x: cos(x)/(1+x**2), [0, inf], omega=1)*2", "pi/E"))

p(4, "Double integrals", r"\int_0^1\!\!\int_0^2 (x + y)\,dy\,dx", [
    ("Inner integral (in y)", r"$\displaystyle\int_0^2 (x + y)\,dy = \left[xy + \frac{y^2}{2}\right]_0^2 = 2x + 2$"),
    ("Outer integral (in x)", r"$\displaystyle\int_0^1 (2x + 2)\,dx = 1 + 2 = 3$"),
], r"3", ("num", "quad(lambda x, y: x + y, [0, 1], [0, 2])", "3"))

p(4, "Double integrals", r"\int_0^1\!\!\int_0^x xy\,dy\,dx", [
    ("Read the region", r"The triangle $0 \le y \le x \le 1$."),
    ("Inner integral", r"$\displaystyle\int_0^x xy\,dy = \frac{x^3}{2}$"),
    ("Outer integral", r"$\displaystyle\int_0^1 \frac{x^3}{2}\,dx = \frac{1}{8}$"),
], r"\dfrac{1}{8}", ("num", "quad(lambda x: x**3/2, [0, 1])", "Rational(1,8)"))

p(4, "Polar coordinates", r"\iint_{x^2 + y^2 \le 1} e^{-(x^2 + y^2)}\,dA", [
    ("Switch to polar", r"$x^2 + y^2 = r^2$ and $dA = r\,dr\,d\theta$, over $0 \le r \le 1$, $0 \le \theta \le 2\pi$."),
    ("Inner integral", r"$\displaystyle\int_0^1 e^{-r^2} r\,dr = \frac{1}{2}\left(1 - e^{-1}\right)$"),
    ("Outer integral", r"$2\pi\cdot\dfrac{1}{2}\left(1 - e^{-1}\right) = \pi\left(1 - \dfrac{1}{e}\right)$"),
], r"\pi\left(1 - \dfrac{1}{e}\right)", ("num", "quad(lambda r, t: exp(-r**2)*r, [0, 1], [0, 2*pi])", "pi*(1-exp(-1))"),
  prompt="Integrate over the unit disc.")

p(4, "Feynman's trick", r"\int_0^{\infty} \frac{\sin x}{x}\,dx", [
    ("Add a parameter", r"Let $I(a) = \displaystyle\int_0^\infty e^{-ax}\frac{\sin x}{x}\,dx$ for $a \ge 0$. We want $I(0)$."),
    ("Differentiate in a", r"$I'(a) = -\displaystyle\int_0^\infty e^{-ax}\sin x\,dx = -\frac{1}{1 + a^2}$"),
    ("Integrate back", r"$I(a) = C - \arctan a$. As $a \to \infty$, $I(a) \to 0$, so $C = \dfrac{\pi}{2}$."),
    ("Set a = 0", r"$I(0) = \dfrac{\pi}{2}$"),
], r"\dfrac{\pi}{2}", ("num", "quadosc(lambda x: sin(x)/x, [0, inf], omega=1)", "pi/2"))

p(4, "Feynman's trick", r"\int_0^1 \frac{x - 1}{\ln x}\,dx", [
    ("Add a parameter", r"Let $I(a) = \displaystyle\int_0^1 \frac{x^a - 1}{\ln x}\,dx$. We want $I(1)$, and $I(0) = 0$."),
    ("Differentiate in a", r"$\dfrac{\partial}{\partial a}\dfrac{x^a - 1}{\ln x} = x^a$, so $I'(a) = \displaystyle\int_0^1 x^a\,dx = \frac{1}{a+1}$."),
    ("Integrate back", r"$I(a) = \ln(a + 1)$, using $I(0) = 0$."),
    ("Set a = 1", r"$I(1) = \ln 2$"),
], r"\ln 2", ("def", "(x-1)/log(x)", "0", "1", "log(2)"))

p(4, "Spherical coordinates", r"\iiint_{x^2+y^2+z^2 \le 1} dV", [
    ("Switch to spherical", r"$dV = \rho^2\sin\phi\,d\rho\,d\phi\,d\theta$ with $0 \le \rho \le 1$, $0 \le \phi \le \pi$, $0 \le \theta \le 2\pi$."),
    ("Separate", r"$\displaystyle\int_0^{2\pi}d\theta\int_0^{\pi}\sin\phi\,d\phi\int_0^1\rho^2\,d\rho = 2\pi\cdot 2\cdot\frac{1}{3}$"),
    ("Answer", r"$\dfrac{4\pi}{3}$, the volume of the unit ball."),
], r"\dfrac{4\pi}{3}", ("num", "quad(lambda r, p, t: r**2*sin(p), [0, 1], [0, pi], [0, 2*pi])", "4*pi/3"),
  prompt="Find the volume of the unit ball.")

p(4, "Symmetry tricks", r"\int_0^{\pi/2} \ln(\sin x)\,dx", [
    ("Use the mirror", r"Since $\sin x$ and $\cos x$ swap under $x \to \tfrac{\pi}{2} - x$, $I = \int_0^{\pi/2}\ln(\cos x)\,dx$ too."),
    ("Add the two", r"$2I = \displaystyle\int_0^{\pi/2}\ln\left(\tfrac12\sin 2x\right)dx = -\frac{\pi}{2}\ln 2 + \int_0^{\pi/2}\ln(\sin 2x)\,dx$"),
    ("Same integral again", r"Let $t = 2x$: $\displaystyle\int_0^{\pi/2}\ln(\sin 2x)\,dx = \frac{1}{2}\int_0^{\pi}\ln(\sin t)\,dt = I$."),
    ("Solve", r"$2I = -\dfrac{\pi}{2}\ln 2 + I$, so $I = -\dfrac{\pi}{2}\ln 2$."),
], r"-\dfrac{\pi}{2}\ln 2", ("def", "log(sin(x))", "0", "pi/2", "-pi*log(2)/2"))

p(4, "Series expansion", r"\int_0^{\infty} \frac{x}{e^x - 1}\,dx", [
    ("Expand as a geometric series", r"$\dfrac{1}{e^x - 1} = \dfrac{e^{-x}}{1 - e^{-x}} = \displaystyle\sum_{n=1}^{\infty} e^{-nx}$"),
    ("Integrate term by term", r"$\displaystyle\int_0^\infty x e^{-nx}\,dx = \frac{1}{n^2}$"),
    ("Sum", r"$\displaystyle\sum_{n=1}^{\infty}\frac{1}{n^2} = \frac{\pi^2}{6}$"),
], r"\dfrac{\pi^2}{6}", ("def", "x/(exp(x)-1)", "0", "oo", "pi**2/6"))

p(4, "Contour integration", r"\int_0^{2\pi} \frac{d\theta}{2 + \cos\theta}", [
    ("Go to the unit circle", r"Let $z = e^{i\theta}$: $\cos\theta = \dfrac{z + z^{-1}}{2}$ and $d\theta = \dfrac{dz}{iz}$."),
    ("Rewrite", r"$\displaystyle\oint_{|z|=1}\frac{2\,dz}{i\left(z^2 + 4z + 1\right)}$"),
    ("Poles", r"$z = -2 \pm \sqrt{3}$; only $z_0 = -2 + \sqrt{3}$ lies inside the circle. The residue of $\dfrac{2}{i(z^2+4z+1)}$ there is $\dfrac{2}{i \cdot 2\sqrt{3}} = \dfrac{1}{i\sqrt{3}}$."),
    ("Residue theorem", r"$2\pi i\cdot\dfrac{1}{i\sqrt{3}} = \dfrac{2\pi}{\sqrt{3}}$"),
], r"\dfrac{2\pi}{\sqrt{3}}", ("def", "1/(2+cos(x))", "0", "2*pi", "2*pi/sqrt(3)"))

p(4, "Beta function", r"\int_0^1 x^2(1 - x)^3\,dx", [
    ("Recognise Beta", r"$B(a, b) = \displaystyle\int_0^1 x^{a-1}(1-x)^{b-1}dx$, so this is $B(3, 4)$."),
    ("Use the Gamma formula", r"$B(a, b) = \dfrac{\Gamma(a)\Gamma(b)}{\Gamma(a+b)} = \dfrac{2!\,3!}{6!}$"),
    ("Simplify", r"$\dfrac{2\cdot 6}{720} = \dfrac{1}{60}$"),
], r"\dfrac{1}{60}", ("def", "x**2*(1-x)**3", "0", "1", "Rational(1,60)"))


def slug(i, prob):
    return f"{prob['level']}-{i + 1:02d}"


def all_problems():
    out = []
    counters = {}
    for prob in P:
        lvl = prob["level"]
        counters[lvl] = counters.get(lvl, 0) + 1
        item = dict(prob)
        item["id"] = f"L{lvl}-{counters[lvl]:02d}"
        out.append(item)
    return out


# ================================================================ Additions (2026-12-18)
# Append only: problem ids come from order within a level, so existing ids stay stable.

# ---- Level 1
p(1, "Polynomials", r"\int \left(6x^5 - 4x^3 + x\right)dx", [
    ("Term by term", r"Integrate each power separately with $\int x^n\,dx = \dfrac{x^{n+1}}{n+1}$."),
    ("Apply the power rule", r"$6\cdot\dfrac{x^6}{6} - 4\cdot\dfrac{x^4}{4} + \dfrac{x^2}{2}$"),
    ("Simplify", r"$x^6 - x^4 + \dfrac{x^2}{2} + C$"),
], r"x^6 - x^4 + \dfrac{x^2}{2} + C", ("ind", "6*x**5-4*x**3+x", "x**6-x**4+x**2/2", (-2, 2)))

p(1, "Fractional powers", r"\int \sqrt[3]{x}\,dx", [
    ("Rewrite as a power", r"$\sqrt[3]{x} = x^{1/3}$"),
    ("Power rule", r"$\dfrac{x^{4/3}}{4/3} = \dfrac{3}{4}x^{4/3}$"),
], r"\tfrac{3}{4}x^{4/3} + C", ("ind", "x**Rational(1,3)", "3*x**Rational(4,3)/4", (0.2, 5)))

p(1, "Split the fraction", r"\int \frac{x^2 - 1}{x^2}\,dx", [
    ("Divide each term", r"$\dfrac{x^2 - 1}{x^2} = 1 - x^{-2}$"),
    ("Integrate", r"$x - \dfrac{x^{-1}}{-1} = x + \dfrac{1}{x}$"),
], r"x + \dfrac{1}{x} + C", ("ind", "(x**2-1)/x**2", "x+1/x", (0.2, 5)))

p(1, "Exponentials", r"\int \left(e^x - \frac{1}{x}\right)dx", [
    ("Two standard results", r"$\int e^x\,dx = e^x$ and $\int \dfrac{1}{x}\,dx = \ln|x|$"),
    ("Combine", r"$e^x - \ln|x| + C$"),
], r"e^x - \ln|x| + C", ("ind", "exp(x)-1/x", "exp(x)-log(x)", (0.2, 4)))

p(1, "The 1/x rule", r"\int_1^{e} \frac{1}{x}\,dx", [
    ("Antiderivative", r"$\ln x$ (here $x > 0$)"),
    ("Evaluate", r"$\ln e - \ln 1 = 1 - 0 = 1$"),
], r"1", ("def", "1/x", "1", "E", "1"))

p(1, "Exponentials", r"\int \left(x + e^x\right)dx", [
    ("Term by term", r"$\int x\,dx = \dfrac{x^2}{2}$ and $\int e^x\,dx = e^x$"),
    ("Combine", r"$\dfrac{x^2}{2} + e^x + C$"),
], r"\dfrac{x^2}{2} + e^x + C", ("ind", "x+exp(x)", "x**2/2+exp(x)", (-2, 2)))

p(1, "Trig basics", r"\int \left(3\cos x - 2\sin x\right)dx", [
    ("Know the pair", r"$\int \cos x\,dx = \sin x$ and $\int \sin x\,dx = -\cos x$"),
    ("Apply with the constants", r"$3\sin x - 2(-\cos x) = 3\sin x + 2\cos x$"),
], r"3\sin x + 2\cos x + C", ("ind", "3*cos(x)-2*sin(x)", "3*sin(x)+2*cos(x)", (-3, 3)))

p(1, "Trig basics", r"\int_0^{\pi} \sin x\,dx", [
    ("Antiderivative", r"$-\cos x$"),
    ("Evaluate", r"$-\cos\pi - (-\cos 0) = 1 + 1 = 2$"),
], r"2", ("def", "sin(x)", "0", "pi", "2"))

p(1, "Signed area", r"\int_0^3 \left(x^2 - 2x\right)dx", [
    ("Antiderivative", r"$\dfrac{x^3}{3} - x^2$"),
    ("Evaluate", r"$(9 - 9) - (0) = 0$"),
    ("Why zero?", r"The curve is below the axis on $(0, 2)$ and above it on $(2, 3)$. The two areas cancel exactly."),
], r"0", ("def", "x**2-2*x", "0", "3", "0"))

p(1, "Definite integrals", r"\int_1^9 \frac{1}{\sqrt{x}}\,dx", [
    ("Antiderivative", r"$\int x^{-1/2}\,dx = 2\sqrt{x}$"),
    ("Evaluate", r"$2\sqrt{9} - 2\sqrt{1} = 6 - 2 = 4$"),
], r"4", ("def", "1/sqrt(x)", "1", "9", "4"))

# ---- Level 2
p(2, "u-substitution", r"\int x^2\left(x^3 + 1\right)^4 dx", [
    ("Choose u", r"Let $u = x^3 + 1$, so $du = 3x^2\,dx$ and $x^2\,dx = \dfrac{du}{3}$."),
    ("Integrate", r"$\dfrac{1}{3}\int u^4\,du = \dfrac{u^5}{15}$"),
    ("Back to x", r"$\dfrac{(x^3+1)^5}{15} + C$"),
], r"\dfrac{(x^3+1)^5}{15} + C", ("ind", "x**2*(x**3+1)**4", "(x**3+1)**5/15", (-1.2, 1.2)))

p(2, "u-substitution", r"\int \cos x\, e^{\sin x}\,dx", [
    ("Choose u", r"Let $u = \sin x$, so $du = \cos x\,dx$."),
    ("Integrate", r"$\int e^u\,du = e^u$"),
    ("Back to x", r"$e^{\sin x} + C$"),
], r"e^{\sin x} + C", ("ind", "cos(x)*exp(sin(x))", "exp(sin(x))", (-3, 3)))

p(2, "u-substitution", r"\int \frac{x}{\sqrt{x^2 + 1}}\,dx", [
    ("Choose u", r"Let $u = x^2 + 1$, so $x\,dx = \dfrac{du}{2}$."),
    ("Integrate", r"$\dfrac{1}{2}\int u^{-1/2}\,du = u^{1/2}$"),
    ("Back to x", r"$\sqrt{x^2 + 1} + C$"),
], r"\sqrt{x^2+1} + C", ("ind", "x/sqrt(x**2+1)", "sqrt(x**2+1)", (-3, 3)))

p(2, "Logarithms", r"\int \frac{2x + 3}{x^2 + 3x + 1}\,dx", [
    ("Spot the derivative", r"$\dfrac{d}{dx}\left(x^2 + 3x + 1\right) = 2x + 3$, exactly the top."),
    ("Use the log rule", r"$\int \dfrac{f'(x)}{f(x)}\,dx = \ln|f(x)|$"),
    ("Answer", r"$\ln\left|x^2 + 3x + 1\right| + C$"),
], r"\ln\left|x^2 + 3x + 1\right| + C", ("ind", "(2*x+3)/(x**2+3*x+1)", "log(x**2+3*x+1)", (0.1, 4)))

p(2, "Logarithms", r"\int \cot x\,dx", [
    ("Write as cosine over sine", r"$\cot x = \dfrac{\cos x}{\sin x}$, and the top is the derivative of the bottom."),
    ("Log rule", r"$\ln|\sin x| + C$"),
], r"\ln|\sin x| + C", ("ind", "cos(x)/sin(x)", "log(sin(x))", (0.2, 3)))

p(2, "Double-angle identity", r"\int \cos^2 x\,dx", [
    ("Use the identity", r"$\cos^2 x = \dfrac{1 + \cos 2x}{2}$"),
    ("Integrate", r"$\dfrac{x}{2} + \dfrac{\sin 2x}{4} + C$"),
], r"\dfrac{x}{2} + \dfrac{\sin 2x}{4} + C", ("ind", "cos(x)**2", "x/2+sin(2*x)/4", (-3, 3)))

p(2, "Trig integrals", r"\int \sec x\tan x\,dx", [
    ("Know the derivative", r"$\dfrac{d}{dx}\sec x = \sec x\tan x$"),
    ("So", r"$\sec x + C$"),
], r"\sec x + C", ("ind", "tan(x)/cos(x)", "1/cos(x)", (-1.2, 1.2)))

p(2, "Inverse trig", r"\int \frac{1}{4 + x^2}\,dx", [
    ("Factor out the 4", r"$\dfrac{1}{4}\int \dfrac{dx}{1 + (x/2)^2}$"),
    ("Substitute", r"Let $u = \dfrac{x}{2}$, $dx = 2\,du$: $\;\dfrac{1}{2}\int \dfrac{du}{1+u^2} = \dfrac{1}{2}\arctan u$"),
    ("Back to x", r"$\dfrac{1}{2}\arctan\dfrac{x}{2} + C$"),
], r"\tfrac{1}{2}\arctan\dfrac{x}{2} + C", ("ind", "1/(4+x**2)", "atan(x/2)/2", (-3, 3)))

p(2, "Inverse trig", r"\int \frac{1}{\sqrt{9 - x^2}}\,dx", [
    ("Factor out the 9", r"$\dfrac{1}{3}\int \dfrac{dx}{\sqrt{1 - (x/3)^2}}$"),
    ("Substitute", r"Let $u = \dfrac{x}{3}$, $dx = 3\,du$: $\;\int \dfrac{du}{\sqrt{1-u^2}} = \arcsin u$"),
    ("Back to x", r"$\arcsin\dfrac{x}{3} + C$"),
], r"\arcsin\dfrac{x}{3} + C", ("ind", "1/sqrt(9-x**2)", "asin(x/3)", (-2.5, 2.5)))

p(2, "Area between curves", r"\int_0^2 \left(2x - x^2\right)dx", [
    ("Find where they meet", r"$x^2 = 2x$ at $x = 0$ and $x = 2$. In between, $2x$ is on top."),
    ("Integrate top minus bottom", r"$x^2 - \dfrac{x^3}{3}\Big|_0^2 = 4 - \dfrac{8}{3} = \dfrac{4}{3}$"),
], r"\dfrac{4}{3}", ("def", "2*x-x**2", "0", "2", "Rational(4,3)"),
  prompt="Find the area enclosed between y = x² and y = 2x.")

# ---- Level 3
p(3, "Integration by parts", r"\int x e^{-x}\,dx", [
    ("Choose u and dv", r"$u = x,\; dv = e^{-x}dx \Rightarrow du = dx,\; v = -e^{-x}$"),
    ("Apply the formula", r"$-x e^{-x} + \int e^{-x}\,dx = -x e^{-x} - e^{-x}$"),
    ("Factor", r"$-e^{-x}(x + 1) + C$"),
], r"-e^{-x}(x + 1) + C", ("ind", "x*exp(-x)", "-exp(-x)*(x+1)", (-2, 3)))

p(3, "Integration by parts", r"\int x\sec^2 x\,dx", [
    ("Choose u and dv", r"$u = x,\; dv = \sec^2 x\,dx \Rightarrow du = dx,\; v = \tan x$"),
    ("Apply the formula", r"$x\tan x - \int \tan x\,dx$"),
    ("Finish", r"$\int \tan x\,dx = -\ln|\cos x|$, so the answer is $x\tan x + \ln|\cos x| + C$."),
], r"x\tan x + \ln|\cos x| + C", ("ind", "x/cos(x)**2", "x*tan(x)+log(cos(x))", (-1.2, 1.2)))

p(3, "Definite by parts", r"\int_1^{e} \ln x\,dx", [
    ("Antiderivative by parts", r"$u = \ln x,\; dv = dx$ gives $x\ln x - x$."),
    ("Evaluate", r"$(e\cdot 1 - e) - (1\cdot 0 - 1) = 0 + 1 = 1$"),
], r"1", ("def", "log(x)", "1", "E", "1"))

p(3, "Trig powers", r"\int \cos^3 x\,dx", [
    ("Peel off one cosine", r"$\cos^3 x = \left(1 - \sin^2 x\right)\cos x$"),
    ("Substitute", r"Let $u = \sin x$: $\;\int (1 - u^2)\,du = u - \dfrac{u^3}{3}$"),
    ("Back to x", r"$\sin x - \dfrac{\sin^3 x}{3} + C$"),
], r"\sin x - \dfrac{\sin^3 x}{3} + C", ("ind", "cos(x)**3", "sin(x)-sin(x)**3/3", (-3, 3)))

p(3, "Trig powers", r"\int \tan^2 x\,dx", [
    ("Use the Pythagorean identity", r"$\tan^2 x = \sec^2 x - 1$"),
    ("Integrate", r"$\tan x - x + C$"),
], r"\tan x - x + C", ("ind", "tan(x)**2", "tan(x)-x", (-1.2, 1.2)))

p(3, "Trig powers", r"\int \sin^3 x\cos^2 x\,dx", [
    ("Peel off one sine", r"$\sin^3 x\cos^2 x = \left(1 - \cos^2 x\right)\cos^2 x\,\sin x$"),
    ("Substitute", r"Let $u = \cos x$, $du = -\sin x\,dx$: $\;-\int \left(u^2 - u^4\right)du = -\dfrac{u^3}{3} + \dfrac{u^5}{5}$"),
    ("Back to x", r"$-\dfrac{\cos^3 x}{3} + \dfrac{\cos^5 x}{5} + C$"),
], r"\dfrac{\cos^5 x}{5} - \dfrac{\cos^3 x}{3} + C", ("ind", "sin(x)**3*cos(x)**2", "cos(x)**5/5-cos(x)**3/3", (-3, 3)))

p(3, "Partial fractions", r"\int \frac{1}{x(x + 1)}\,dx", [
    ("Split", r"$\dfrac{1}{x(x+1)} = \dfrac{1}{x} - \dfrac{1}{x+1}$"),
    ("Integrate", r"$\ln|x| - \ln|x + 1| + C = \ln\left|\dfrac{x}{x+1}\right| + C$"),
], r"\ln\left|\dfrac{x}{x+1}\right| + C", ("ind", "1/(x*(x+1))", "log(x)-log(x+1)", (0.2, 5)))

p(3, "Partial fractions", r"\int \frac{x + 1}{x^2 - 4}\,dx", [
    ("Set up", r"$\dfrac{x+1}{(x-2)(x+2)} = \dfrac{A}{x-2} + \dfrac{B}{x+2}$, so $x + 1 = A(x+2) + B(x-2)$."),
    ("Solve", r"$x = 2$: $\;3 = 4A$, so $A = \tfrac34$. $\quad x = -2$: $\;-1 = -4B$, so $B = \tfrac14$."),
    ("Integrate", r"$\dfrac{3}{4}\ln|x - 2| + \dfrac{1}{4}\ln|x + 2| + C$"),
], r"\tfrac{3}{4}\ln|x-2| + \tfrac{1}{4}\ln|x+2| + C", ("ind", "(x+1)/(x**2-4)", "3*log(x-2)/4+log(x+2)/4", (2.5, 6)))

p(3, "Repeated factors", r"\int \frac{2x}{(x + 1)^2}\,dx", [
    ("Set up for a repeated factor", r"$\dfrac{2x}{(x+1)^2} = \dfrac{A}{x+1} + \dfrac{B}{(x+1)^2}$, so $2x = A(x+1) + B$."),
    ("Solve", r"Matching $x$ gives $A = 2$; then $x = -1$ gives $B = -2$."),
    ("Integrate", r"$2\ln|x + 1| + \dfrac{2}{x + 1} + C$"),
], r"2\ln|x+1| + \dfrac{2}{x+1} + C", ("ind", "2*x/(x+1)**2", "2*log(x+1)+2/(x+1)", (0, 5)))

p(3, "Trig substitution", r"\int \frac{1}{\sqrt{x^2 + 1}}\,dx", [
    ("Substitute", r"Let $x = \tan\theta$, $dx = \sec^2\theta\,d\theta$, $\sqrt{x^2+1} = \sec\theta$."),
    ("Simplify", r"$\int \sec\theta\,d\theta = \ln|\sec\theta + \tan\theta|$"),
    ("Back to x", r"$\ln\left(x + \sqrt{x^2 + 1}\right) + C$"),
], r"\ln\left(x + \sqrt{x^2+1}\right) + C", ("ind", "1/sqrt(x**2+1)", "log(x+sqrt(x**2+1))", (-3, 3)))

p(3, "Trig substitution", r"\int \frac{x^2}{\sqrt{1 - x^2}}\,dx", [
    ("Substitute", r"Let $x = \sin\theta$, $dx = \cos\theta\,d\theta$, $\sqrt{1 - x^2} = \cos\theta$."),
    ("Simplify", r"$\int \sin^2\theta\,d\theta = \dfrac{\theta}{2} - \dfrac{\sin\theta\cos\theta}{2}$"),
    ("Back to x", r"$\dfrac{1}{2}\left(\arcsin x - x\sqrt{1 - x^2}\right) + C$"),
], r"\tfrac{1}{2}\left(\arcsin x - x\sqrt{1-x^2}\right) + C", ("ind", "x**2/sqrt(1-x**2)", "(asin(x)-x*sqrt(1-x**2))/2", (-0.9, 0.9)))

# ---- Level 4
p(4, "Improper integrals", r"\int_0^1 \frac{1}{\sqrt{x}}\,dx", [
    ("The problem is at 0", r"Write $\displaystyle\lim_{a\to0^+}\int_a^1 x^{-1/2}\,dx$."),
    ("Integrate", r"$\displaystyle\lim_{a\to0^+}\left[2\sqrt{x}\right]_a^1 = \lim_{a\to0^+}\left(2 - 2\sqrt{a}\right)$"),
    ("Take the limit", r"$= 2$. The area is finite even though the curve shoots up at $0$."),
], r"2", ("def", "1/sqrt(x)", "0", "1", "2"))

p(4, "Improper integrals", r"\int_0^{\infty} e^{-2x}\,dx", [
    ("Write as a limit", r"$\displaystyle\lim_{b\to\infty}\int_0^b e^{-2x}\,dx = \lim_{b\to\infty}\left[-\frac{e^{-2x}}{2}\right]_0^b$"),
    ("Take the limit", r"$\displaystyle\lim_{b\to\infty}\left(\frac{1}{2} - \frac{e^{-2b}}{2}\right) = \frac{1}{2}$"),
], r"\dfrac{1}{2}", ("def", "exp(-2*x)", "0", "oo", "Rational(1,2)"))

p(4, "Improper integrals", r"\int_2^{\infty} \frac{1}{x(\ln x)^2}\,dx", [
    ("Substitute", r"Let $u = \ln x$, $du = \dfrac{dx}{x}$. The limits become $\ln 2$ and $\infty$."),
    ("Integrate", r"$\displaystyle\int_{\ln 2}^{\infty} u^{-2}\,du = \left[-\frac{1}{u}\right]_{\ln 2}^{\infty}$"),
    ("Evaluate", r"$0 - \left(-\dfrac{1}{\ln 2}\right) = \dfrac{1}{\ln 2}$"),
], r"\dfrac{1}{\ln 2}", ("num", "quad(lambda u: exp(u) / (exp(u) * u**2), [log(2), inf])", "1/log(2)"))

p(4, "Gamma function", r"\int_0^{\infty} \sqrt{x}\,e^{-x}\,dx", [
    ("Recognise Gamma", r"$\sqrt{x} = x^{3/2 - 1}$, so this is $\Gamma\!\left(\tfrac{3}{2}\right)$."),
    ("Use Γ(n+1) = nΓ(n)", r"$\Gamma\!\left(\tfrac32\right) = \tfrac12\,\Gamma\!\left(\tfrac12\right)$"),
    ("Use Γ(1/2) = √π", r"$\dfrac{\sqrt{\pi}}{2}$"),
], r"\dfrac{\sqrt{\pi}}{2}", ("def", "sqrt(x)*exp(-x)", "0", "oo", "sqrt(pi)/2"))

p(4, "Beta function", r"\int_0^{\pi/2} \sin^2 x\cos^2 x\,dx", [
    ("Trig form of Beta", r"$\displaystyle\int_0^{\pi/2}\sin^{2a-1}x\cos^{2b-1}x\,dx = \frac{1}{2}B(a, b)$. Here $a = b = \tfrac32$."),
    ("Gamma formula", r"$\dfrac{1}{2}\cdot\dfrac{\Gamma(\frac32)^2}{\Gamma(3)} = \dfrac{1}{2}\cdot\dfrac{\pi/4}{2}$"),
    ("Simplify", r"$\dfrac{\pi}{16}$"),
], r"\dfrac{\pi}{16}", ("def", "sin(x)**2*cos(x)**2", "0", "pi/2", "pi/16"))

p(4, "Double integrals", r"\int_0^1\!\!\int_0^1 x y^2\,dy\,dx", [
    ("Separate", r"The region is a square and the integrand is a product, so it splits: $\displaystyle\int_0^1 x\,dx\cdot\int_0^1 y^2\,dy$."),
    ("Evaluate", r"$\dfrac{1}{2}\cdot\dfrac{1}{3} = \dfrac{1}{6}$"),
], r"\dfrac{1}{6}", ("num", "quad(lambda x, y: x*y**2, [0, 1], [0, 1])", "Rational(1,6)"))

p(4, "Polar coordinates", r"\iint_{x^2 + y^2 \le 4} dA", [
    ("Switch to polar", r"$dA = r\,dr\,d\theta$ over $0 \le r \le 2$, $0 \le \theta \le 2\pi$."),
    ("Integrate", r"$\displaystyle\int_0^{2\pi}\!\!\int_0^2 r\,dr\,d\theta = 2\pi\cdot 2 = 4\pi$"),
    ("Check", r"That is the area of a circle of radius $2$: $\pi r^2 = 4\pi$."),
], r"4\pi", ("num", "quad(lambda r, t: r, [0, 2], [0, 2*pi])", "4*pi"),
  prompt="Find the area of the disc of radius 2.")

p(4, "Feynman's trick", r"\int_0^{\infty} \frac{e^{-x} - e^{-2x}}{x}\,dx", [
    ("Add a parameter", r"Let $I(a) = \displaystyle\int_0^\infty \frac{e^{-x} - e^{-ax}}{x}\,dx$. We want $I(2)$, and $I(1) = 0$."),
    ("Differentiate in a", r"$I'(a) = \displaystyle\int_0^\infty e^{-ax}\,dx = \frac{1}{a}$"),
    ("Integrate back", r"$I(a) = \ln a$, using $I(1) = 0$. So $I(2) = \ln 2$."),
], r"\ln 2", ("def", "(exp(-x)-exp(-2*x))/x", "0", "oo", "log(2)"))

p(4, "Contour integration", r"\int_{-\infty}^{\infty} \frac{dx}{x^2 + 2x + 2}", [
    ("Poles", r"$z^2 + 2z + 2 = 0$ at $z = -1 \pm i$. Only $-1 + i$ is in the upper half-plane."),
    ("Residue", r"$\dfrac{1}{(-1+i) - (-1-i)} = \dfrac{1}{2i}$"),
    ("Residue theorem", r"$2\pi i\cdot\dfrac{1}{2i} = \pi$. (Check: completing the square gives $\arctan(x+1)$, which also gives $\pi$.)"),
], r"\pi", ("def", "1/(x**2+2*x+2)", "-oo", "oo", "pi"))

p(4, "Contour integration", r"\int_{-\infty}^{\infty} \frac{dx}{1 + x^4}", [
    ("Poles in the upper half-plane", r"$z^4 = -1$ at $z_1 = e^{i\pi/4}$ and $z_2 = e^{3i\pi/4}$."),
    ("Residues", r"$\operatorname{Res} = \dfrac{1}{4z^3} = -\dfrac{z}{4}$ (since $z^4 = -1$). Sum: $-\dfrac{z_1 + z_2}{4} = -\dfrac{i\sqrt{2}}{4}$."),
    ("Residue theorem", r"$2\pi i\cdot\left(-\dfrac{i\sqrt2}{4}\right) = \dfrac{\pi\sqrt{2}}{2} = \dfrac{\pi}{\sqrt{2}}$"),
], r"\dfrac{\pi}{\sqrt{2}}", ("def", "1/(1+x**4)", "-oo", "oo", "pi/sqrt(2)"))

p(4, "Symmetry tricks", r"\int_0^{\pi} \frac{x\sin x}{1 + \cos^2 x}\,dx", [
    ("Reflect", r"Replace $x$ by $\pi - x$: $\sin$ is unchanged and $\cos^2$ is unchanged, so $I = \displaystyle\int_0^\pi \frac{(\pi - x)\sin x}{1 + \cos^2 x}\,dx$."),
    ("Add the two forms", r"$2I = \pi\displaystyle\int_0^\pi \frac{\sin x}{1 + \cos^2 x}\,dx$"),
    ("Substitute u = cos x", r"$\displaystyle\int_{-1}^{1}\frac{du}{1+u^2} = \frac{\pi}{2}$, so $2I = \dfrac{\pi^2}{2}$."),
    ("Answer", r"$I = \dfrac{\pi^2}{4}$"),
], r"\dfrac{\pi^2}{4}", ("def", "x*sin(x)/(1+cos(x)**2)", "0", "pi", "pi**2/4"))
