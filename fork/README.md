# How this fork works

Postern tracks stable [T3 Code](https://github.com/pingdotgg/t3code) releases. Upstream lands
hundreds of commits a day, so the parts of the fork a script can produce are never edited by hand.

| Branch    | Holds                                                                      |
| --------- | -------------------------------------------------------------------------- |
| `vendor`  | An upstream release after `build-vendor-tree.sh`. Generated, never edited. |
| `postern` | `vendor` plus Postern's own changes. Work happens here.                    |

`build-vendor-tree.sh` does three things to a clean release:

- deletes everything in [removed-paths.txt](removed-paths.txt);
- renames the product and its identity with [transform.mjs](transform.mjs);
- moves translations to their new keys, since a key is a hash of the English text.

## What the rename protects

Postern must be able to run beside an installed T3 Code without touching it. These differ on purpose:

|             | T3 Code              | Postern                        |
| ----------- | -------------------- | ------------------------------ |
| Data folder | `~/.t3`              | `~/.postern`                   |
| Variables   | `T3CODE_*`           | `POSTERN_*`                    |
| Server port | 3773                 | 4773                           |
| Dev ports   | 13773, 5733          | 14773, 6733                    |
| App id      | `com.t3tools.t3code` | `io.github.thedanchez.postern` |
| Links       | `t3code://`          | `postern://`                   |
| Command     | `t3`                 | `postern`                      |

Variables matter most: anything started from a T3 Code terminal inherits its `T3CODE_*` values,
including the path of its data folder.

Internal names that never leave the process, such as the `@t3tools/*` packages, are left alone. So
is `t3@…` on npm: the `postern` package there belongs to someone else.

## Taking an upstream release

```sh
sh fork/sync.sh v0.1.18
```

If a cut in `transform.mjs` no longer matches, the script stops and names it. Then:

```sh
vp run check
vp run i18n:check
```

Skip `knip:check` for now: it reports the shared code only the mobile apps used. Phase 2 removes
more users of that code, so it gets pruned once, after that.

A renamed test can fail because it used the old name as sample data. Hand the failing files to
`restore-sample-tests.sh`: it keeps upstream's text where that passes, and leaves real failures.

Read the release for new outbound calls before merging it.

## Icons

`node fork/icons.mjs` redraws every icon from one path.
