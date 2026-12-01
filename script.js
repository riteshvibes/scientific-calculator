const expressionDisplay = document.querySelector("#expression");
const resultDisplay = document.querySelector("#result");
const statusMessage = document.querySelector("#status-message");
const modeLabel = document.querySelector("#mode-label");
const angleValue = document.querySelector("#angle-value");
const angleToggle = document.querySelector("#angle-toggle");
const memoryIndicator = document.querySelector("#memory-indicator");
const toast = document.querySelector("#toast");

let expression = "";
let lastAnswer = 0;
let memory = null;
let isRadians = false;
let justEvaluated = false;
let toastTimeout;

const prettyExpression = (value) =>
  value
    .replaceAll("*", " × ")
    .replaceAll("/", " ÷ ")
    .replaceAll("-", " − ")
    .replaceAll("+", " + ")
    .replaceAll("^", " ^ ")
    .replaceAll("√", "√")
    .replace(/\s+/g, " ")
    .trim();

function formatNumber(value) {
  if (!Number.isFinite(value)) {
    throw new Error("Result is outside the calculator's range");
  }
  if (Object.is(value, -0) || Math.abs(value) < 1e-14) value = 0;
  const rounded = Number(value.toPrecision(12));
  return rounded.toLocaleString("en-US", {
    maximumFractionDigits: 12,
    useGrouping: true,
  });
}

function tokenize(source) {
  const normalized = source.replaceAll("×", "*").replaceAll("÷", "/").replaceAll("−", "-");
  const tokens = [];
  let index = 0;

  while (index < normalized.length) {
    const remaining = normalized.slice(index);
    const whitespace = remaining.match(/^\s+/);
    if (whitespace) {
      index += whitespace[0].length;
      continue;
    }

    const number = remaining.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i);
    if (number) {
      tokens.push({ type: "number", value: Number(number[0]) });
      index += number[0].length;
      continue;
    }

    const identifier = remaining.match(/^[a-zA-Z]+/);
    if (identifier) {
      tokens.push({ type: "identifier", value: identifier[0].toLowerCase() });
      index += identifier[0].length;
      continue;
    }

    const symbol = normalized[index];
    if ("+-*/^()%!".includes(symbol) || symbol === "√") {
      tokens.push({ type: "symbol", value: symbol });
      index += 1;
      continue;
    }
    throw new Error("Check the expression");
  }

  return tokens;
}

function calculate(source) {
  const tokens = tokenize(source);
  let position = 0;
  const peek = () => tokens[position];
  const take = () => tokens[position++];

  function parseExpression() {
    let value = parseTerm();
    while (peek()?.value === "+" || peek()?.value === "-") {
      const operator = take().value;
      const right = parseTerm();
      value = operator === "+" ? value + right : value - right;
    }
    return value;
  }

  function parseTerm() {
    let value = parseUnary();
    while (peek()?.value === "*" || peek()?.value === "/") {
      const operator = take().value;
      const right = parseUnary();
      if (operator === "/" && right === 0) throw new Error("Cannot divide by zero");
      value = operator === "*" ? value * right : value / right;
    }
    return value;
  }

  function parseUnary() {
    if (peek()?.value === "+") {
      take();
      return parseUnary();
    }
    if (peek()?.value === "-") {
      take();
      return -parseUnary();
    }
    if (peek()?.value === "√") {
      take();
      const value = parseUnary();
      if (value < 0) throw new Error("Square root needs a non-negative number");
      return Math.sqrt(value);
    }
    return parsePower();
  }

  function parsePower() {
    let value = parsePostfix();
    if (peek()?.value === "^") {
      take();
      value **= parseUnary();
    }
    return value;
  }

  function parsePostfix() {
    let value = parsePrimary();
    while (peek()?.value === "%" || peek()?.value === "!") {
      const operator = take().value;
      if (operator === "%") {
        value /= 100;
      } else {
        if (!Number.isInteger(value) || value < 0 || value > 170) {
          throw new Error("Factorial needs a whole number from 0 to 170");
        }
        let factorial = 1;
        for (let factor = 2; factor <= value; factor += 1) factorial *= factor;
        value = factorial;
      }
    }
    return value;
  }

  function parsePrimary() {
    const token = take();
    if (!token) throw new Error("Enter an expression");

    if (token.type === "number") return token.value;
    if (token.value === "(") {
      const value = parseExpression();
      if (take()?.value !== ")") throw new Error("Close the parentheses");
      return value;
    }

    if (token.type === "identifier") {
      if (token.value === "pi") return Math.PI;
      if (token.value === "e") return Math.E;
      if (token.value === "ans") return lastAnswer;

      if (take()?.value !== "(") throw new Error(`Use ${token.value}(...)`);
      const argument = parseExpression();
      if (take()?.value !== ")") throw new Error("Close the parentheses");
      return applyFunction(token.value, argument);
    }

    throw new Error("Check the expression");
  }

  const value = parseExpression();
  if (position !== tokens.length) throw new Error("Check the expression");
  if (!Number.isFinite(value)) throw new Error("Result is outside the calculator's range");
  return value;
}

function applyFunction(name, value) {
  const angle = isRadians ? value : (value * Math.PI) / 180;
  switch (name) {
    case "sin":
      return Math.sin(angle);
    case "cos":
      return Math.cos(angle);
    case "tan":
      if (Math.abs(Math.cos(angle)) < 1e-14) throw new Error("Tangent is undefined here");
      return Math.tan(angle);
    case "asin":
      return fromRadians(Math.asin(value));
    case "acos":
      return fromRadians(Math.acos(value));
    case "atan":
      return fromRadians(Math.atan(value));
    case "log":
      if (value <= 0) throw new Error("Log needs a positive number");
      return Math.log10(value);
    case "ln":
      if (value <= 0) throw new Error("Ln needs a positive number");
      return Math.log(value);
    case "sqrt":
      if (value < 0) throw new Error("Square root needs a non-negative number");
      return Math.sqrt(value);
    case "cbrt":
      return Math.cbrt(value);
    case "exp":
      return Math.exp(value);
    case "pow10":
      return 10 ** value;
    default:
      throw new Error("Unknown function");
  }
}

function fromRadians(value) {
  return isRadians ? value : (value * 180) / Math.PI;
}

function preview() {
  if (!expression) return { value: 0, error: null };
  try {
    return { value: calculate(expression), error: null };
  } catch (error) {
    return { value: null, error };
  }
}

function render() {
  expressionDisplay.textContent = expression ? prettyExpression(expression) : "";
  const outcome = preview();
  resultDisplay.classList.remove("error");

  if (outcome.error) {
    resultDisplay.textContent = expression ? "…" : "0";
    statusMessage.textContent = expression ? "Complete the expression" : "Ready when you are";
  } else {
    resultDisplay.textContent = formatNumber(outcome.value);
    statusMessage.textContent = justEvaluated ? "Calculated" : expression ? "Live result" : "Ready when you are";
  }
}

function appendValue(value) {
  if (justEvaluated && /^[\d.]$/.test(value)) expression = "";
  if (justEvaluated && /^(?:sin|cos|tan|log|ln|√|π|e|\()/.test(value)) expression = "";
  justEvaluated = false;

  if (value === ".") {
    const currentNumber = expression.match(/(?:^|[+\-*/^(])(\d*\.?\d*)$/)?.[1] ?? "";
    if (currentNumber.includes(".")) return;
    if (!currentNumber) value = "0.";
  }
  expression += value;
  render();
}

function evaluate() {
  if (!expression.trim()) return;
  try {
    lastAnswer = calculate(expression);
    expression = String(lastAnswer);
    justEvaluated = true;
    render();
    statusMessage.textContent = "Calculated";
  } catch (error) {
    resultDisplay.textContent = error.message;
    resultDisplay.classList.add("error");
    statusMessage.textContent = "Could not calculate";
  }
}

function clearAll() {
  expression = "";
  justEvaluated = false;
  resultDisplay.classList.remove("error");
  render();
}

function backspace() {
  if (justEvaluated) {
    clearAll();
    return;
  }
  const functionCall = /(?:sin|cos|tan|asin|acos|atan|log|ln|sqrt|cbrt|exp|pow10)\($/;
  expression = functionCall.test(expression) ? expression.replace(functionCall, "") : expression.slice(0, -1);
  render();
}

function changeSign() {
  if (!expression) {
    expression = "-";
  } else if (justEvaluated) {
    expression = String(-lastAnswer);
    justEvaluated = false;
  } else {
    expression = `-(${expression})`;
  }
  render();
}

function currentValue() {
  const outcome = preview();
  if (outcome.error) throw outcome.error;
  return outcome.value;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove("visible"), 1500);
}

document.querySelector(".keypad").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.value !== undefined) {
    const inverseFunctions = {
      "sin(": "asin(",
      "cos(": "acos(",
      "tan(": "atan(",
      "log(": "pow10(",
      "ln(": "exp(",
      "√(": "cbrt(",
    };
    appendValue(event.shiftKey ? inverseFunctions[button.dataset.value] ?? button.dataset.value : button.dataset.value);
    return;
  }

  switch (button.dataset.action) {
    case "clear":
      clearAll();
      break;
    case "backspace":
      backspace();
      break;
    case "equals":
      evaluate();
      break;
    case "sign":
      changeSign();
      break;
    case "memory-clear":
      memory = null;
      memoryIndicator.hidden = true;
      showToast("Memory cleared");
      break;
    case "memory-recall":
      if (memory !== null) appendValue(String(memory));
      break;
    case "memory-add":
    case "memory-subtract":
      try {
        const value = currentValue();
        memory = (memory ?? 0) + (button.dataset.action === "memory-add" ? value : -value);
        memoryIndicator.hidden = false;
        showToast(button.dataset.action === "memory-add" ? "Added to memory" : "Subtracted from memory");
      } catch {
        showToast("Enter a valid expression first");
      }
      break;
  }
});

angleToggle.addEventListener("click", () => {
  isRadians = !isRadians;
  angleToggle.classList.toggle("radians", isRadians);
  angleValue.textContent = isRadians ? "RAD" : "DEG";
  modeLabel.textContent = isRadians ? "RAD" : "DEG";
  render();
});

document.querySelector("#copy-button").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(formatNumber(currentValue()).replaceAll(",", ""));
    showToast("Result copied");
  } catch {
    showToast("Nothing to copy yet");
  }
});

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (/^\d$/.test(event.key) || ".()+-*/^%! ".includes(event.key)) {
    if (event.key !== " ") {
      appendValue(event.key);
      event.preventDefault();
    }
    return;
  }
  if (event.key === "Enter" || event.key === "=") {
    evaluate();
    event.preventDefault();
  } else if (event.key === "Backspace") {
    backspace();
  } else if (event.key === "Escape" || event.key === "Delete") {
    clearAll();
  }
});

render();
