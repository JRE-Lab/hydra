// Step 1: look for suspicious patterns in the code. This step is deliberately jumpy.
// It is allowed to be wrong, because every suspicion has to be proved in step 2.

function* walk(node) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const n of node) yield* walk(n);
    return;
  }
  if (node.nodeType) yield node;
  for (const [key, value] of Object.entries(node)) if (key !== "typeDescriptions" && typeof value === "object") yield* walk(value);
}

const position = (node) => Number(node.src.split(":")[0]);
const isMember = (n, object, member) => n.nodeType === "MemberAccess" && n.memberName === member && n.expression?.name === object;
const mentions = (node, object, member) => [...walk(node)].some((n) => isMember(n, object, member));

/** Finds the variable at the bottom of things like balances[user].amount */
function baseVariable(n) {
  while (n && (n.nodeType === "IndexAccess" || n.nodeType === "MemberAccess")) n = n.baseExpression ?? n.expression;
  return n?.referencedDeclaration;
}

function stateWrites(body, stateIds) {
  return [...walk(body)].flatMap((n) => {
    const target = n.nodeType === "Assignment" ? n.leftHandSide
      : n.nodeType === "UnaryOperation" && ["++", "--", "delete"].includes(n.operator) ? n.subExpression : null;
    const id = target && baseVariable(target);
    return stateIds.has(id) ? [{ id, at: position(n) }] : [];
  });
}

const payments = (body) => [...walk(body)].filter((n) => {
  if (n.nodeType !== "FunctionCall") return false;
  const f = n.expression;
  if (f.nodeType === "FunctionCallOptions") return f.names.includes("value") && f.expression.memberName === "call";
  return f.nodeType === "MemberAccess" && ["transfer", "send"].includes(f.memberName) && f.expression.typeDescriptions?.typeString === "address payable";
});

export function detect(contract) {
  const parts = contract.node.nodes;
  const variables = parts.filter((n) => n.nodeType === "VariableDeclaration");
  const stateIds = new Set(variables.map((v) => v.id));
  // An "owner" is any address the contract compares with the caller.
  const owners = new Set();
  for (const n of walk(parts)) {
    if (n.nodeType !== "BinaryOperation" || !["==", "!="].includes(n.operator)) continue;
    for (const [a, b] of [[n.leftExpression, n.rightExpression], [n.rightExpression, n.leftExpression]]) {
      if ((isMember(a, "msg", "sender") || isMember(a, "tx", "origin")) && stateIds.has(b.referencedDeclaration)) owners.add(b.referencedDeclaration);
    }
  }

  const found = [];
  for (const fn of parts) {
    if (fn.nodeType !== "FunctionDefinition" || fn.kind !== "function" || !fn.body) continue;
    if (!["public", "external"].includes(fn.visibility) || ["view", "pure"].includes(fn.stateMutability)) continue;
    const line = contract.source.slice(0, position(fn)).split("\n").length;
    const add = (rule, why, extra = {}) => found.push({ rule, why, line, function: fn.name, inputs: fn.parameters.parameters.map((p) => p.typeDescriptions.typeString), ...extra });
    const paid = payments(fn.body);
    const writes = stateWrites(fn.body, stateIds);

    const firstCall = paid.find((p) => p.expression.nodeType === "FunctionCallOptions");
    if (firstCall && writes.some((w) => w.at > position(firstCall))) add("reentrancy", "Sends money before it updates its own records.");

    if (!fn.modifiers.length && !mentions(fn.body, "msg", "sender") && !mentions(fn.body, "tx", "origin")) {
      const owner = writes.find((w) => owners.has(w.id));
      if (owner) add("missing-access-check", "Changes the owner without checking who is calling.", { variable: variables.find((v) => v.id === owner.id).name });
      else if (paid.length) add("missing-access-check", "Sends money without checking who is calling.");
    }

    if (mentions(fn.body, "tx", "origin")) add("tx-origin", "Checks who started the transaction instead of who is calling.");
  }
  return found;
}
