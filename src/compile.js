import solc from "solc";

/** Compile one Solidity file. Imports are refused, so a scan never reads other files or the network. */
export function compile(name, source) {
  const input = {
    language: "Solidity",
    sources: { [name]: { content: source } },
    settings: { evmVersion: "shanghai", outputSelection: { "*": { "": ["ast"], "*": ["abi", "evm.bytecode.object", "evm.methodIdentifiers", "storageLayout"] } } },
  };
  const out = JSON.parse(solc.compile(JSON.stringify(input), { import: () => ({ error: "imports are not supported" }) }));
  const errors = (out.errors ?? []).filter((e) => e.severity === "error");
  if (errors.length) throw new Error(errors[0].formattedMessage.trim());
  const ast = out.sources[name].ast;
  return ast.nodes
    .filter((n) => n.nodeType === "ContractDefinition" && n.contractKind === "contract" && !n.abstract)
    .map((node) => {
      const c = out.contracts[name][node.name];
      return { name: node.name, file: name, source, node, abi: c.abi, bytecode: c.evm.bytecode.object, selectors: c.evm.methodIdentifiers, storage: c.storageLayout.storage };
    });
}
