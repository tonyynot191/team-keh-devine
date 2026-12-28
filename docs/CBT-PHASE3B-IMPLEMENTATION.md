# Team Keh & Devine CBT — Phase 3B

## Included
- Student CBT route at `/app/cbt`, linked from the academic hub and app Services screen.
- Published exam discovery with free and premium access states.
- Learning mode with immediate answer feedback and explanations.
- Exam mode with a countdown and server-side duration enforcement.
- Attempt submission, scoring, historical question/option snapshots, and post-submission review.
- Admin CBT workspace at `/admin/cbt` for topics, questions, exams, publication, and individual premium access grants/revocation.
- Both APP and WEB authenticated sessions are accepted for student CBT API calls.

## Existing database contract
This implementation uses the eight CBT models already present in `src/prisma/contract.prisma` and the generated `src/prisma/contract.json` / `contract.d.ts` in the supplied project snapshot.

## Important installation boundary
This Phase 3B installer changes application files only. It does not run SQL, Prisma migrations, migration signing, migration planning, deployment, or Git operations. The live database must receive the verified CBT foundation separately before the new API routes can operate. The old draft migration `20261228T1527_cbt_phase3a_foundation` must not be applied.

## Validation performed on package source
- TypeScript/TSX transpile syntax validation passed for every changed source file.
- A full Next.js build/typecheck could not be run in this isolated package workspace because the uploaded archive intentionally excludes `node_modules`.
