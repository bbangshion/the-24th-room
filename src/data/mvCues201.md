# MV sync 20.1

The timestamps in mvCues201.ts are fan estimates for specific video IDs. No audio, lyrics, artwork or video is embedded in this dataset. No remote reference service is queried during playback. Do not present these timings as confirmed vocal credits.

## Processing

* 18 existing credit sequences were matched to the same ordered metadata on random_k. Start changes use the numeric cue positions, with consecutive identical credits grouped. Five pairs of identical timestamps share one on-screen interval. This is an estimate of simultaneous participation.
* A median lead from corresponding LRCLIB timestamps was subtracted before mapping to the MV. Dream Drip uses romanized alignment. Fly Up uses entry 43112930. For Bubble Gum Girl the time difference varies unusually, so the first common onset was used. Its last interval uses the median of six recent intervals. The end for other tracks uses a trailing time marker, capped at the outro or duration.
* Touch+ uses Anri's edition-specific cast labels and the mean of two timed entries at 20 changes. Baby Flower in Japanese is deliberately unassigned.
* SponsorBlock music_offtopic markers were converted to milliseconds, classified as head, middle and tail by their position, then used to shift subsequent starts and bound the end. Playback is never skipped. Three additional internal gaps come from blank time markers on Rising, Cherry Talk and Hit the Floor. Without intro information a zero head offset is assumed. No leading or trailing silence is assigned to a singer.
* Exact runtime is metadata for the linked MV edition. Player timestamps remain authoritative. The controls shift estimates only. A previously saved start remains pinned. A measured review takes priority over automatic cues.
* Reference agreement and passing simulated player tests do not prove that the underlying singer or frame is correct. No real media was included in the test run. Suggested checks include Dream Drip, Bubble Gum Girl, Q&A and Touch+ for possible intro differences, plus the first group credit of Girls Never Die and Fly Up.

## Sources and attribution

Numeric metadata from [random_k](https://randomklyrics.com/), [Anri](https://anri-knrb.com/) and [LRCLIB](https://lrclib.net/). IDs below refer to LRCLIB entries. Full song texts are excluded.

Adapted non-music timing data from [SponsorBlock contributors](https://sponsor.ajay.app/database/) is licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The derived numerical timing table is shared non-commercially under the same terms. The changes described above include rounding, selection, offset adjustment and splitting at interruptions. This notice covers the data and does not change the license of the player code. Retain attribution when redistributing.

| Edition | Video ID | Vocal source | Timing IDs | Lead removed in ms | MV edit windows in ms |
| --- | --- | --- | --- | --- | --- |
| Dream Drip | eznv4iznl_w | [BDaMt3f2lgo](https://randomklyrics.com/lyrics/triples-aura-dream-drip-color-coded-lyrics-line-distribution) | 42570999 | 9000 | Unknown |
| Andless | uqJ6GDJSyfY | [Rbgfyf5dbss](https://randomklyrics.com/lyrics/triples-andless-color-coded-lyrics-line-distribution) | 40061438 | 8085 | 165040–173565 |
| Baby Flower | 6q8UMVXhXsE | [2IBJ26yJqRs](https://randomklyrics.com/lyrics/triples-baby-flower-color-coded-lyrics-line-distribution) | 36004253 | 11085 | 0–250, 183831–190876 |
| Bubble Gum Girl | LfS0-022cq8 | [W1PqmwkGAF4](https://randomklyrics.com/lyrics/triples-msnz-sun-bubble-gum-girl-color-coded-lyrics-line-distribution) | 24957622 | 10330 | Unknown |
| Cameo Love | With0YDpuWQ | [-ONJKWg4k8g](https://randomklyrics.com/lyrics/triples-msnz-moon-cameo-love-color-coded-lyrics-line-distribution) | 29464729 | 2060 | 157741–166000 |
| Fly Up | vpXtzSpyV_8 | [zQ-myB_kMfk](https://randomklyrics.com/lyrics/triples-msnz-neptune-fly-up-color-coded-lyrics-line-distribution) | 43112930 | 8050 | 157839–164000 |
| Q&A | TvmLPQ7iBLQ | [UWd5E1N-zvM](https://randomklyrics.com/lyrics/triples-msnz-zenith-qa-color-coded-lyrics-line-distribution) | 25263173 | 8550 | Unknown |
| Password | m25wQkLg1jc | [WVXcsPKyHE4](https://randomklyrics.com/lyrics/triples-password-color-coded-lyrics-line-distribution) | 29777619 | 11380 | 0–15500, 187200–198221 |
| Untitled | 2EtFv4apgvo | [D9jTmfXHWxY](https://randomklyrics.com/lyrics/triples-hatchi-untitled-color-coded-lyrics-line-distribution) | 15577613 | 10035 | 2–5569, 163547–170201 |
| 깨어 (Are You Alive) | pTycfmVzdl8 | [dWCi0EIi8YI](https://randomklyrics.com/lyrics/triples-are-you-alive-color-coded-lyrics-line-distribution) | 30783544 | 12000 | 0–2585, 109550–113325, 190036–200178 |
| Hit the Floor | aKyt6Ahxwss | [D74Rpeb1Ut4](https://randomklyrics.com/lyrics/triples-visionary-vision-hit-the-floor-color-coded-lyrics-line-distribution) | 32384718 | 8220 | 0–5550, 180679–187037 |
| Girls Never Die | 2tda_TCjz8w | [a6BhvfYeIRc](https://randomklyrics.com/lyrics/triples-girls-never-die-color-coded-lyrics-line-distribution) | 9114720 | 10205 | 122245–142698, 205399–224161 |
| Door | PqKZctzEW1o | [X9D6V_b1UzU](https://randomklyrics.com/lyrics/triples-aria-door-color-coded-lyrics-line-distribution) | 6759896 | 11040 | 0–16986, 208266–212901 |
| Invincible | KMythzAnNK0 | [I9IoYs3xwIg](https://randomklyrics.com/lyrics/triples-evolution-invincible-color-coded-lyrics-line-distribution) | 4378318 | 1835 | 195045–199666 |
| Girls’ Capitalism | OvtoY0lfYJ8 | [9aZbqeKJYbM](https://randomklyrics.com/lyrics/triples-lovelution-girls-capitalism-color-coded-lyrics-line-distribution) | 4780748 | 4240 | 0–11276, 227324–240841 |
| Touch+ | xYXqVV4biGY | [Anri](https://anri-knrb.com/en/touch-triples-color-coded-lyrics-rom-eng-2/) | 5247789, 3439094 | 0 | Unknown |
| Cherry Talk | uE_T_t6s_Go | [ILO4GwJImVU](https://randomklyrics.com/lyrics/triples-krystal-eyes-cherry-talk-color-coded-lyrics-line-distribution) | 6759012 | 60 | 0–2859, 173044–191961 |
| Rising | 3TQd2ahq6oU | [L8o74_JcqaM](https://randomklyrics.com/lyrics/triples-rising-color-coded-lyrics-line-distribution) | 7374700 | 12075 | 0–7022, 164444–188881 |
| Generation | 0cZ7o0Wn_dc | [6zrDMkU0M-o](https://randomklyrics.com/lyrics/acid-angel-from-asia-generation-color-coded-lyrics-line-distribution) | 2739394 | 14135 | 0–4899, 168123–191221 |
