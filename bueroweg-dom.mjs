export function el(parent, tag, content = "", className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = content;
  parent.append(node);
  return node;
}

export function button(parent, text, click, options = {}) {
  const node = el(parent, "button", text, options.primary ? "office-primary" : "");
  node.type = "button";
  node.disabled = !!options.disabled;
  if (options.pressed !== undefined) node.setAttribute("aria-pressed", options.pressed);
  node.addEventListener("click", click);
  return node;
}
