# Contributing

## Branches

- `main` is the released code. Do not commit to it directly.
- Work on a branch such as `feat/order-api` or `fix/cart-total`, push it often, and open a pull request.

## Commits

- One change per commit, small enough to describe in a line.
- Start with a verb: “Add curved text to the studio”, “Fix price for 50 pieces”.
- Update the documentation and the tests in the same commit as the code they describe.
- Never commit passwords, keys or customer data.

Before pushing:

```bash
npm test && npm run typecheck && npm run lint
```

GitHub runs the same checks and a full build on every pull request (`.github/workflows/check.yml`). Merge only when they pass.

## Versions

Versions are `MAJOR.MINOR.PATCH`:

- **PATCH** (0.2.1) fixes something.
- **MINOR** (0.3.0) adds something people can see or use.
- **MAJOR** (1.0.0) is the first version that takes real orders, and later any change that breaks saved orders.

To release:

1. Move the notes under “Unreleased” in `CHANGELOG.md` to a new version with today's date.
2. Set the same number with `npm version 0.3.0 --no-git-tag-version`, and commit both.
3. Run `npm run build`.
4. Tag and push: `git tag -a v0.3.0 -m "v0.3.0" && git push --follow-tags`.
