# CyberSense Roadmap

What happens to CyberSense **after** the portfolio submission.
The submitted version is the git tag `frame-portfolio-submission` (commit `4fe9bf1`).
Everything below was done or planned after that.

## Done

| Date | What | Where |
|---|---|---|
| 2026-11-12 | Fixed XSS in the UI, URL scanner matching bugs, blacklist always "danger", requirements.txt encoding. Added 16 tests | PR #1 |
| 2026-11-12 | Split `01_frontend/index.html` into `index.html` + `style.css` + `app.js` | branch `refactor/split-frontend` |

## To do

| # | Task | Size | Notes |
|---|---|---|---|
| 1 | Interview practice: 30-second answer, then mock interview | medium | |
| 2 | Experiment: AI-only vs AI + rules on unknown senders | medium | Needs real messages (news, police warnings, family phones, LINE chats) |
| 3 | Rest of the bug list in `CLAUDE_DRAFT.md`: rate limiting, shared brand list, small fixes | small–medium | |
| 4 | Tidy up notes: update `.claude/CLAUDE.md` (old endpoint and file names) | small | |
| 5 | Deploy to Hugging Face Spaces: a real link that works 24/7, no ngrok | medium | Model is already on Hugging Face |
| 6 | Desktop layout: use the full screen on a computer instead of a 412px phone box | medium | |
| 7 | Fix the train/test leak, retrain, and update the 100% score in the README | medium | See below |

### Task 7: the train/test leak

**Problem:** AI-generated messages were modelled on real ones, then all 700 were mixed and split one message at a time. A real message can land in train while its copy lands in test, so the 100% score is probably too high.

**Fix** (suggested by a KMUTT CPE student):

1. Group each real message with the messages generated from it. The links weren't recorded, so group by similarity.
2. Split by group, so a whole group stays in train, val, or test.
3. Retrain and report the new score, even if it is lower. Also report the score on real messages only.
4. Say in the README that the dataset is part real, part AI-generated.

**Related, but a different problem:** the model may use shortcuts, such as "phone number sender = scam" or masking tags like `[OTP_NUMS]` = normal. Check this when retraining.

## How to run it on your own computer

```
uvicorn main:app
```

Then open http://localhost:8000. VS Code "Go Live" only shows the page; it can't run the AI.

## Run the tests

```
python -m unittest discover tests
```
