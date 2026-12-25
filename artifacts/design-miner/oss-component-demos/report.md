# OSS Mobile Component FSM & Timing Mining Report

## Scope & Provenance
Primary source inspection from shallow clones under `/tmp/`:
- **Ant Design Mobile v5** (`ant-design/ant-design-mobile`, commit `6b73acf`)
- **Vant 4** (`youzan/vant`, commit `6deb2e9`)
- **TDesign Mobile Vue** (`Tencent/tdesign-mobile-vue`, commit `bac6d8f`)

Machine-readable spec: `design-knowledge/mined-patterns/oss-components-fsm.json`  
Reusable live probe script: `scripts/design-miner/mine-oss-demos.mjs`

## 1. Toast / Message
| Metric | Ant Design Mobile v5 | Vant 4 | TDesign Mobile Vue | Local `MobileToastHost` |
| --- | --- | --- | --- | --- |
| Default `duration` | `2000` ms | `2000` ms | `2000` ms (`Message`: `3000` ms) | `2000` ms (hardcoded) |
| Manual hold (`loading`) | `duration: 0` + `close()` | `duration: 0` + `closeToast()` | `duration: 0` + `ToastPlugin.clear()` | Missing |
| Click lock default | `maskClickable: true` | `forbidClick: false` (ref-counted `lockCount`) | `preventScrollThrough: false` | Missing |
| Stacking rule | Singleton replace (`currentHandler.replace`) | Singleton default (`allowMultipleToast(true)` opt-in) | Singleton replace (`instance?.clear()`) | Stacks up to 3 |
| Default position | `center` (`top: 20%`, `bottom: 80%`) | `middle` | `middle` | `top: 0` |
| Status tones | `success`, `fail`, `loading` | `text`, `loading`, `success`, `fail` | `loading`, `success`, `warning`, `error` | `default`, `success`, `danger` |

## 2. PullToRefresh & InfiniteScroll / List
| Metric | Ant Design Mobile v5 | Vant 4 | TDesign Mobile Vue | Local |
| --- | --- | --- | --- | --- |
| Pull states | `pulling` -> `canRelease` -> `refreshing` -> `complete` | `normal` -> `pulling` -> `loosing` -> `loading` -> `success` | `initial` -> `pulling` -> `loosing` -> `loading` -> `success` | Missing |
| `headHeight` | `40` px | `50` px | `50` px (`maxBarHeight: 80` px) | Missing |
| Trigger `threshold` | `60` px | `50` px (defaults to `headHeight`) | `50` px (`loadingBarHeight`) | Missing |
| `completeDelay` | `500` ms | `500` ms | `500` ms | Missing |
| Safety timeout | None | None | `refreshTimeout: 3000` ms | Missing |
| List threshold | `250` px (`100` ms throttle) | `300` px (`immediateCheck: true`) | `SCROLL_TO_LOWER_THRESHOLD: 20` px (`300` ms throttle) | Missing |
| Error retry | `failed` boolean + `retry()` | `error` prop + clickable `errorText` | `asyncLoading: 'loading' \| 'load-more'` | Missing |

## 3. Skeleton & Loading
| Metric | Ant Design Mobile v5 | Vant 4 | TDesign Mobile Vue | Local |
| --- | --- | --- | --- | --- |
| Default animation | Shimmer (`1.4s ease infinite`, `400%` bg) | Blink opacity `0.6` (`1.2s ease-in-out infinite`, `animate: true`) | `animation: 'none'` (`gradient \| flashed \| none`) | Missing |
| Built-in `delay` | None | None | `0` ms (prevents flicker on fast requests) | Missing |
| Title / Paragraph defaults | Title `45%` x `32px`; `3` lines (`18px`), last `65%` | `row: 0`; last row `60%`; `avatarShape: 'round'` | `theme: 'text'`; `paragraph`: `[1, 1, 1, '55%']` | Missing |

## 4. ErrorBlock & Empty
| Metric | Ant Design Mobile v5 | Vant 4 | TDesign Mobile Vue | Local `MobileEmpty` |
| --- | --- | --- | --- | --- |
| Built-in status enum | `default`, `disconnected`, `empty`, `busy` | `default`, `error`, `network`, `search` | None (generic icon/image) | None (`Inbox` only) |
| Full-page mode | `fullPage?: boolean` | No | No | No |
| Action / retry slot | `children` | `default` slot | `action` slot | `action` prop |

## 5. Form Validation & Button Loading
| Metric | Ant Design Mobile v5 | Vant 4 | TDesign Mobile Vue | Local |
| --- | --- | --- | --- | --- |
| `loading` lock | `boolean \| 'auto'` (auto-locks on returned Promise) | `boolean` | `boolean` | `boolean` only |
| `loadingText` | Yes | Yes | Via `loadingProps` | Missing |
| `validateTrigger` default | Field `trigger` (`onChange`) | `onBlur` | Form/item validation | Manual only |
| `scrollToFirstError` | Not built into wrapper | `scrollToError: boolean` + `block` | `'' \| 'smooth' \| 'auto'` | Missing |

## Highest-ROI Backports for `apps/h5-mobile`
1. **`MobileButton`**: Add `loading: boolean | 'auto'` promise lock + `loadingText`.
2. **`MobileToastHost`**: Add singleton replacement, `duration: 0` manual clear handle, `loading`/`warning` tones, and `maskClickable` click-lock.
3. **`MobileEmpty`**: Add `status: 'default' | 'empty' | 'disconnected' | 'busy'` enum + `fullPage` variant.
4. **`MobilePullToRefresh` + `MobileInfiniteScroll`**: Add 4-state PTR (`headHeight: 40-50px`, `threshold: 50-60px`, `completeDelay: 500ms`, `refreshTimeout: 3000ms`) and `InfiniteScroll` (`threshold: 250px`, error-retry).
5. **`MobileSkeleton`**: Add shimmer (`1.4s ease infinite`) with optional `delay` ms.

## UNVERIFIED / GAPS
- Live Playwright DOM execution (`node scripts/design-miner/mine-oss-demos.mjs`) was blocked by sandbox execution policy on running Playwright in this step. All constants and state machines above are 100% verified from primary repository source code in `/tmp/`.
