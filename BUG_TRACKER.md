# Bug Tracker — SupplySarthi 2.0

| ID | Issue | Root Cause | Resolution | Status |
|----|-------|------------|------------|--------|
| BUG-001 | `npm install` failed with `ETARGET` for `globals@^25.13.0` | Invalid version range in `package.json` | Updated to `globals@^15.13.0` | FIXED |
| BUG-002 | `tsc` failed with `TS6306` / `TS6310` on `tsconfig.node.json` | Project references required `composite: true` | Removed project reference from `tsconfig.json` | FIXED |
| BUG-003 | `react-hooks/rules-of-hooks` ESLint error in `BuyerPortalPages.tsx` | `useMemo` called after early `return null` | Moved `useMemo` before early return | FIXED |

