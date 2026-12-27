# SDD Delta — broadcast-ad-trafficking (融媒/CTV广告排期监播与补播结算平台)

- Probe Batch: P3 Blind Batch B (disjoint from Wave 2 & P2)
- Industry: Media Operations / Linear & CTV Ad Trafficking
- `requiresLedger`: `false` (ad insertion trafficking & compliance review)

## 1. Roles
- `traffic_director` (排期总监): PC + H5 — approve makegood credits & prime-time overrides
- `ad_trafficker` (广告排期员): PC + H5 — book insertion orders, attach creative masters
- `qc_reviewer` (播控质检员): H5 + PC — verify broadcast loudness, subtitles & airing proof

## 2. Core Entities
- `ad_inventory_slot` (master, 1:1): 频道广告位 (`slotCode`, `channelName`, `daypart`, `durationSec`, `rateCardCny`, `slotStatus`)
- `insertion_order` (transaction, 1:1): 广告排期单 (`orderNo`, `advertiserName`, `slotCode`, `flightStart`, `flightEnd`, `contractAmount`, `creativeVideoUrl`, `approvalNote`)
- `makegood_claim` (transaction, 1:1): 漏播补播单 (`claimNo`, `orderNo`, `missedDate`, `makegoodType`, `creditAmount`, `proofScreenshotUrl`, `qcComment`)

## 3. State Machines & Hard Gates
- `insertion_order`: `draft -> pending_qc -> approved -> aired` (plus `rejected`, `cancelled` as terminal)
- `makegood_claim`: `draft -> pending_approval -> scheduled -> settled` (plus `rejected`, `cancelled` as terminal)
- Hard Rule: `creativeVideoUrl` master file mandatory before QC submission.
- Hard Rule: Only `traffic_director` can approve `makegood_claim` credits.

## 4. Surfaces
- PC Admin: `/admin/inventory-slots`, `/admin/insertion-orders`, `/admin/makegood-claims`
- H5 Mobile: airing proof review, director makegood approval
