# The MCP server: the log, one file per session

The log of AI-assisted sessions from 2026-12-22 on. `SESSION.md` holds the state a session needs; these files hold why things are as they are, and are read only when `SESSION.md` points here, or when no decision record or document says why something is as it is. The entries before 2026-12-22 are in `../HISTORY.md`, the archive, which is no longer added to.

- **One file per session,** written by the session's own close (armature-practice's `update-session.md`, step 3) and never edited after it, except by a dated note at its end. Its shape is the shape `HISTORY.md`'s entries have: the heading, "Where things stood at the close", Done, Session notes, Facts worth keeping, Decisions taken, Moved from SESSION.md.
- **Named `<date>-<name>.md`:** the local date the session closed (`date +%F`, never a UTC time from `gh`) and a short name for its work, usually its Orca workspace's, such as `2026-12-22-repo-setup.md`. A second session the same day takes a different name, so two closes never write one file.
- **Newest first** is the reverse of the names: `ls -r .claude/history/`. Cite an entry by its file name.
- **Why a folder and not one file:** several sessions can run at once, each in its own Orca worktree, and closes that prepended to one file always met; one file each cannot conflict (armature-practice's `practice.md` § Sessions, decided 2026-12-21).
