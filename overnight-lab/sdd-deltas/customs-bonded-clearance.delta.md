# SDD Delta — customs-bonded-clearance (跨境报关与保税仓核放合规平台)

- Probe Batch: P3 Blind Batch B (disjoint from Wave 2 & P2)
- Industry: Cross-Border Trade Compliance & Bonded Logistics
- `requiresLedger`: `false` (customs declaration & inspection gate workflow)

## 1. Roles
- `compliance_lead` (关务合规主管): PC + H5 — approve high-value tariff overrides & release holds
- `customs_broker` (报关专员): PC + H5 — draft declarations, attach commercial invoices/packing lists
- `bond_inspector` (保税仓查验员): H5 + PC — verify seal integrity, record inspection exception findings

## 2. Core Entities
- `hs_tariff_item` (master, 1:1): HS编码库 (`hsCode`, `goodsCategory`, `dutyRatePct`, `vatRatePct`, `supervisionFlag`, `effectiveDate`)
- `customs_declaration` (transaction, 1:1): 报关核注单 (`declarationNo`, `hsCode`, `declaredValueUsd`, `originCountry`, `brokerName`, `invoicePdfUrl`, `auditRemark`)
- `inspection_hold` (transaction, 1:1): 布控查验单 (`holdNo`, `declarationNo`, `riskLevel`, `sealNo`, `findingNote`, `evidencePhotoUrl`)

## 3. State Machines & Hard Gates
- `customs_declaration`: `draft -> pending_review -> submitted -> cleared` (plus `rejected`, `cancelled` as terminal)
- `inspection_hold`: `draft -> inspecting -> pending_release -> released` (plus `seized`, `cancelled` as terminal)
- Hard Rule: `invoicePdfUrl` commercial invoice PDF mandatory before declaration submission.
- Hard Rule: Only `compliance_lead` can release a `high` risk `inspection_hold`.

## 4. Surfaces
- PC Admin: `/admin/hs-tariffs`, `/admin/declarations`, `/admin/inspection-holds`
- H5 Mobile: seal verification photo upload, compliance hold release approval
