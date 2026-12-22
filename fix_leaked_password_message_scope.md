# Fix Scope: A Clear Message When Sign-Up Rejects a Leaked Password

**Status:** Implemented, proof battery clean. Draft PR is held for merge approval, per the standing workflow.

## The problem

Supabase Auth can reject passwords that appear in known data breaches ("Prevent use of leaked passwords", checked against HaveIBeenPwned). The project doesn't have it on yet: it needs Supabase's Pro plan, and the project is on Free. But once it is on, the app would mislabel the rejection.

Sign-up's error text comes from `authErrorText()`'s `weak-password` branch. That branch shows Supabase's own message when it starts "Password should…" (the length and character rules). Otherwise it falls back to **"That password is too short."** A leaked-password rejection doesn't start "Password should", so a learner whose password was long but leaked would be told it was too short.

## What Supabase sends

The app sends no API-version header, so Auth answers in its legacy error shape. That is the shape the QA mock already imitates for the length rule. HTTP 422:

```json
{ "code": 422, "error_code": "weak_password",
  "msg": "Password is known to be weak and easy to guess, please choose a different one.",
  "weak_password": { "reasons": ["pwned"] } }
```

`reasons` lists every rule the password failed: `length`, `characters`, `pwned`. `msg` joins one English sentence per failed rule, with the leaked-password sentence last. A short leaked password such as `abc` fails two rules at once: `["length", "pwned"]`, with msg `"Password should be at least 6 characters. Password is known to be weak…"`.

## Fix

In `authErrorText()`'s `weak-password` branch only:

- **A leaked password** (`"pwned"` in `weak_password.reasons`, or Supabase's "known to be weak" sentence in `msg` if `reasons` is missing): **"That password is on a list of passwords leaked in data breaches, so it isn’t safe to use. Choose a different one."**
- **Leaked and breaking another rule:** Supabase's "Password should…" sentences come first, unchanged (they carry the project's real numbers), then **"That password is also on a list of passwords leaked in data breaches, so it isn’t safe to use. Choose a different one."** Supabase's own leaked-password sentence is dropped, so the learner reads one explanation, not two.
- **Every other weak-password case** is unchanged: Supabase's "Password should…" text, else "That password is too short."

The wording says the password is *on a list*, not that the learner's account was breached. Many people share common passwords, and this app was not breached. The check keys on `reasons`, not on Supabase's English, so a reworded Supabase message still gets the right text. If the leaked sentence were reworded, the only risk is that it appears alongside the app's, which is still correct.

## Not in scope

- **Turning the setting on.** It is a Supabase dashboard switch, on Pro and above.
- **Signing in.** Supabase's docs say existing users can still sign in with a password that fails a newer rule. The app's sign-in path is unchanged. A new QA case proves that a sign-in reply carrying a `weak_password` note still signs the learner in normally. Telling learners at sign-in that their password is on a leaked list would be a separate feature.
- **Changing or resetting a password.** The app has no such flow.

## Invariants

- No new request of any kind; the signed-out path is untouched (CLAUDE.md).
- `buildAudioControl()` / `playArabicAudio()` untouched; no `content/*.json` change.
- No existing assertion changed. The existing weak-password case (`abc` → "Password should be at least 6 characters.") still passes as before.

## Acceptance

- The new QA check covers sign-up with a leaked password, with a leaked and too-short password, and with reasons missing but Supabase's sentence present. Each shows the right text, stores no session or device ID, and restores the submit button. Signing in when the reply carries `weak_password` stores the session as usual.
- `npm run qa`, `npm run content:check`, `node tools/lint-fixtures.js` and `node tools/a11y-audit.js` stay clean.
