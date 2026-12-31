# Art requests

One file per request. Claude Code writes them and Codex makes the art. See [AGENTS.md](../AGENTS.md#art-requests) for the steps.

- **Name:** `NNN-short-name.md`, such as `001-title-banner.md`. Take the next free number. Numbers are never reused or changed.
- **Order:** the lowest number goes first.
- **Status:** the first line under the title. `todo` is waiting, `done` has its art delivered.
- **Next:** the lowest-numbered request with `Status: todo`.

To list what is waiting:

```sh
grep -l '^Status: todo' art-requests/[0-9]*.md
```

Start each request from [TEMPLATE.md](TEMPLATE.md).
