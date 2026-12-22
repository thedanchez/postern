# Postern

A private desktop and web app for coding agents. It runs OpenCode, Pi and Oh My Pi on your own
machine and talks only to the services you configure.

**Postern is an unofficial fork, based on the T3 Code source code. It is not affiliated with,
endorsed by, or maintained by T3 Tools, Inc.** For the original, see
[pingdotgg/t3code](https://github.com/pingdotgg/t3code).

## Status

Early work. **Do not rely on the privacy goal yet:** the code still contains upstream's telemetry
and update checks until phase 1 is done.

- [x] Phase 0: own name, data folder, ports and app id; mobile apps and hosted services removed
- [ ] Phase 1: remove telemetry and every connection you did not ask for
- [ ] Phase 2: OpenCode, Pi and Oh My Pi only
- [ ] Phase 3: models from a custom AI gateway
- [ ] Phase 4: MCP servers from the gateway
- [ ] Phase 5: skills from the gateway
- [ ] Phase 6: packaged app

## Run it from source

Needs the Node version in `package.json`. The resource monitor also needs Rust.

```sh
npx pnpm@12.26.0 install
npx vp run dev:desktop   # desktop app
npx vp run dev           # server and web app; open the pairing URL it prints
```

Data lives in `~/.postern`. Postern does not read or write `~/.t3`.

## Contributing

[fork/README.md](fork/README.md) explains how the fork follows upstream.

## Licence

MIT. See [LICENSE](LICENSE), which keeps the original copyright notice. T3 Code's names and logos
are not covered by it and are not used here; see [TRADEMARK.md](TRADEMARK.md).
