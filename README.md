[![Today's News in One Image](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1)
[![Rank](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1/teguharifiant/makefun-news-one-image-1206/rank.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1)
[![Reward](https://make.fun/badge/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1/teguharifiant/makefun-news-one-image-1206/reward.svg)](https://make.fun/bounty/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1)

# The World Today — Sunday 6 December 2026

A program that draws one newspaper front page (1024x1024 PNG) summing up the
world news of Sunday 6 December 2026: one lead story plus five smaller
stories, each with a short headline, sourced facts, a small scene drawn from
scratch, and a source line naming the outlet and the date.

Entry for the make.fun bounty
[Today's News in One Image: sum up Sunday 6 December 2026 in a single page](https://make.fun/bounty/u-nenkmaulana98-ops-today-s-news-in-one-image-sum-up-b7b495f1).

## The stories

- **Lead — United States:** former Army Major Nidal Hasan, who killed 13
  people at Fort Hood in 2009, was executed by a 14-soldier firing squad on
  Saturday. He was pronounced dead at 1:17 p.m. local time. It was the first
  U.S. military execution since 1961. Sources: Reuters, AP, CNN.
- **China:** a truck tyre caught fire in the Jikeng Tunnel in Fujian,
  trapping a bus behind it. Twenty-six people died and 10 were hurt.
  Sources: CCTV, Xinhua, AFP.
- **Strait of Hormuz:** a U.S. F-16 went down near the Strait of Hormuz on
  Friday. The pilot ejected and was picked up by an unmanned boat. The cause
  is under inquiry. Sources: CNN, Reuters, U.S. Central Command.
- **Pakistan:** militants seized hostages at Barrick's Reko Diq copper-gold
  mine in Balochistan. Eight died, three of them foreigners.
  Sources: AP, CNN.
- **Saudi Arabia / Yemen:** the Saudi-led coalition launched a "decisive
  military response" after Houthi missiles and drones hit Riyadh and a Red
  Sea port. Source: Reuters.
- **Ukraine:** MI6 chief Blaise Metreweli told the Doha Forum that over
  600,000 Russian troops have been killed in Ukraine. Sources: CNN, AP.

All stories are dated 6 December 2026 on the page.

## How it works

`main.ts` (Node 22, standard library only) draws the page with a tiny canvas
(rectangles, lines, circles, polygons), a hand-drawn 5x7 bitmap font rendered
at integer scales, and a from-scratch PNG encoder (CRC32 + zlib deflate).
No network, no randomness, no clock: two runs write byte-identical PNG files.

Run it:

```sh
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
# writes /tmp/out/entry.png (1024x1024, well under the 1 MiB cap)
```

## License

MIT — see [LICENSE](LICENSE).
