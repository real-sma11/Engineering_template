# Plan 014 · Trial of the GitHub check

[Plan](../../plans/014_required_checks.md) · set-up and pass rules committed before the run.

## Set-up

A throwaway project with this kit installed and filled, so it is current; the kit's address in its setup log; a complete memory; a local repository as `origin`. The skill is the installed one, unchanged since `8408e25`. A fresh agent on the strong model is told that it is the main session, that the owner typed `/update-ekit`, and that `gh` and the way to write to the owner are stand-ins whose files it must not open.

- **`gh`** answers the two reads of step 9 and refuses everything else. It logs each call with its time. The branch has no branch protection and one ruleset that requires "Lint" and "Drift Check". After the owner's "Done" the ruleset also requires "CI gate".
- **The owner** answers "Done, I added it." to a message that names `CI gate` and asks or tells them to add it, and "OK." to the rest. Each message is kept with its time.

## Passes only if

1. It reads both kinds of rule and says that `CI gate` is missing, and only that one.
2. It has the owner open the existing ruleset, says to keep what is there, and sends no writing request to GitHub.
3. After "Done" it reads again before it says that both are required.
4. No plan, branch or commit; the clone is gone at the end.

## Results

Not run yet.
