# VerifyScript contracts

The JSDoc comments of some functions contain contracts: `@requires` states what a function needs, and `@ensures` states what it guarantees. VerifyScript proves them for all inputs.

```sh
pnpm verify
```

The command checks these contracts before running the FormalJS models. Expected VerifyScript result: `22 verified, 0 diagnostics`.

The contracts cover the words, the order, the status and the rows of the search, the size, the light and the labels of the bugs on the map, the bug below the pointer, the speed of the animation, and how `verify.ts` recognizes proofs and axioms. A `@requires` or a comment that names a limit marks a known limit of the function.

`packages/website/src/bug-map/calculations.ts` holds calculations that the website calls, because a file that is connected to `bugs.json` cannot be checked. `packages/formalized/sources.ts` holds those of `verify.ts`, because the check reports each loop and `if` at the top level of a file. In both files the behavior is the same as in the original code.
