# STATE

Rules that came out of real failures. Each one is here because something broke without it.

- **A page that writes must read first.** A form that only writes shows defaults, and the student
  who comes back to change one thing silently overwrites the choice they made before. The
  preferences page reads the profile and the saved subjects, prefills from them, and deletes the
  subjects the student unchecked.
- **A save is not a save until it is read back.** After a write, the next read has to return what was
  written; a 2xx on the write proves only that the request was accepted.
- **Never submit without JavaScript.** The save button ships `disabled` and the script enables it, so
  a page without JS does nothing rather than submitting a GET and looking saved.
- **A number counted in one batch over a paginated API is not a measurement.** PostgREST and
  Supabase storage both cap a page at 1000 rows; page with `Range` or `offset` before quoting a total.
- **Record the old value before an UPDATE on live content.** A rename that touched 12 rows lost the
  previous image URLs because nobody read them first.
- **Search before inserting.** Six rows were inserted on top of six that already existed.
- **Two columns for one fact will disagree.** A question takes its subject from its paper, not from
  its own column.
- **Grade belongs to the subject, not the site.** Programming is second year; baccalaureate is a
  track and carries no grade at all.
- **A 200 on an image is not the image on the page.** Open the page and look at it.
- **A DB write is not on the site until a build runs after it.** The build reads content once, at
  its start; rows inserted while it was running land in the next build, not that one. Write, then
  rebuild, then read the page.

- **A build that reads a file needs a guard on that file.** The pull path refused to write a short
  bank; the build path had no check at all, so a valid-JSON snapshot with `questions: []` would have
  published an empty site and gone green. The build now stops on a missing `built_at`, under 1000
  questions, or under 5 subjects, and writes nothing.
- **A snapshot nobody pulls is a site that quietly stops updating.** The daily pull is a scheduled
  GitHub Action, not a person remembering.
- **A generated file in git doubles the repo on every pull.** `src/data/supabase/index.js` is rebuilt
  from the snapshot on every build, so it is gitignored and the snapshot is the only committed copy.
- **Write the snapshot atomically.** tmp + rename in the same folder: an interrupted pull must leave
  the previous snapshot, never half a file for the next build to read.

- **An unread CI setting is a design constraint, not a question for the owner.** The build command
  in the Cloudflare dashboard could not be read from outside, so `publish` was made to pull only
  when the snapshot is missing or over 24 hours old. Now `build` and `publish` both end up reading
  the committed snapshot, and no deploy pulls 17 MB just to throw the result away.
