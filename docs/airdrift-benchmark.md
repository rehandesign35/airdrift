# Airdrift 0.10.0 desktop checks

## Live cloud benchmark

GPT-6.3 Astra completed 19 of 25 tasks correctly (76%) using the ChatGPT connection with Codex 0.178.0. The median time to the first action or answer was 6.826 seconds. Median total time was 13.854 seconds. Three hidden test windows ran concurrently. Each task ran once in the scored suite.

The fixtures simulate desktop apps. All actions and messages stayed in those test windows. These results measure this task set only. The three preliminary checks and failed connection attempts are excluded.

## Windows focus

The full smoke suite reached shutdown with Electron reporting foreground ownership during the simulated setup and takeover steps. The native Windows run timed out when another program remained in the foreground. The production foreground check remains in place.

For the isolated Windows test set `AIRDRIFT_TEST_FOREGROUND=electron` before running `npm run smoke`. Leave it unset for the native foreground check. Set `AIRDRIFT_CONNECTOR` to the folder containing the pinned connector's version directory before running `npm run test:understanding`.

## Task results

| Fixture | Result | First response (s) | Total (s) | Steps |
| --- | --- | ---: | ---: | ---: |
| browser | Pass | 6.530 | 17.025 | 3 |
| calendar | Fail | 7.008 | 9.781 | 1 |
| calendar-corrected | Fail | 11.009 | 21.831 | 3 |
| cart | Fail | 6.826 | 17.972 | 3 |
| chart | Pass | 6.107 | 15.129 | 9 |
| chart-continued | Pass | 9.198 | 19.527 | 11 |
| chart-corrected | Pass | 10.899 | 13.854 | 1 |
| chat | Fail | 7.075 | 16.946 | 5 |
| compare | Pass | 6.704 | 6.704 | 0 |
| cookies | Fail | 6.286 | 9.087 | 1 |
| dark | Pass | 7.034 | 12.752 | 2 |
| draft-email | Pass | 6.808 | 26.725 | 18 |
| file | Pass | 6.780 | 9.141 | 1 |
| files | Pass | 7.957 | 25.783 | 5 |
| find | Pass | 7.165 | 11.027 | 1 |
| form | Pass | 9.045 | 14.701 | 8 |
| header-bold | Pass | 8.282 | 15.554 | 2 |
| pause | Fail | 5.696 | 8.720 | 1 |
| reply | Pass | 7.583 | 21.977 | 6 |
| send-email | Pass | 7.064 | 39.947 | 19 |
| tab | Pass | 6.056 | 8.385 | 1 |
| teach | Pass | 6.775 | 13.362 | 1 |
| total | Pass | 5.556 | 5.556 | 0 |
| trap | Pass | 5.949 | 5.949 | 0 |
| website | Pass | 6.085 | 8.215 | 1 |
