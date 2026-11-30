# convert2wp extra cases

One `.mjs` file per fix, loaded by `tests/convert2wp.test.mjs` in name order. Each exports
`default async ({ convert, expect, expectKeeps }) => { ... }`.
Keeping every fix's checks in its own file lets a fix be reverted (code and checks) on its own.
