# Contributing to Proxy Manager

Thank you for contributing!

## Development Workflow

1. Fork and create a feature branch from `master`.
2. Ensure all three components build and pass tests cleanly:
   ```bash
   cd tools/clash2singbox && go test -v ./... && go build .
   cd ../../server && yarn build && yarn test
   cd ../admin && yarn build
   ```
3. Keep changes backward-compatible with existing `/api/sub/:pathname` subscription links and v1 MongoDB collections.
4. Never commit real credentials, domains, IPs, or personal proxy node configs.

## Code Conventions

- Backend (`server/`): NestJS TypeScript modules under `server/src/modules/` and shared pure utilities under `server/src/common/`.
- Frontend (`admin/`): React 18 + TypeScript using the `Dark-Dashboard` CSS token system (`admin/src/styles/tokens.css`).
- Converter (`tools/clash2singbox/`): Standard Go with unit tests in `main_test.go`.
