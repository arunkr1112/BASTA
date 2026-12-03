# MAX-93499 — FD Backed Business Loan (BLO Part 2) — Simple Explainer

> **One line:** Bank wants to give Business Loans against a customer's Fixed Deposit. This ticket is the backend work: verify the FD is genuinely usable, and lock it (lien) before any money is disbursed.

---

## 1. First, the words you'll keep seeing

| Term | What it actually means here |
|---|---|
| **FD** | Fixed Deposit — customer's money parked with the bank for a fixed period |
| **Lien** | A lock on the FD. Once lien-marked, the customer cannot break or withdraw that FD until the loan is repaid. This is what makes the loan "secured" |
| **Base / One Base** | A monthly file prepared by the analytics team (BIU). It lists which customers get a pre-approved offer, and for how much. Our journey trusts this file as the starting point |
| **PQ journey** | "Pre-Qualified" journey — the existing BL flow where the offer comes from base, so the customer doesn't go through full underwriting |
| **STP case** | "Straight Through Processing" — application is clean enough that no human (Ops) needs to touch it; system completes it end to end |
| **Ops case** | Application needs a human check (e.g. business address changed for SP customers) before it proceeds |
| **Staging** | The step where we push the approved application's data into **FinnOne** (the loan management system) so the loan account actually gets created |
| **Soft drop** | We politely stop the customer ("cannot proceed right now") without permanently rejecting them. No rejection is recorded against them |
| **DLQ** | Dead Letter Queue — when an API call keeps failing even after retries, the event lands here and the tech-support team investigates manually. The case waits; it doesn't silently die |
| **ESB** | Enterprise Service Bus — the middleware through which we call all bank systems (Finacle, FinnOne etc.) |
| **BLA ID** | Our Business Loan Application reference number (e.g. BLA000001234567) |

---

## 2. The product in plain words

Some customers already have a Fixed Deposit with the bank — active, and on **auto-renewal** (it keeps renewing itself, never "matures and closes"). The bank's idea:

> "You already gave us your money as an FD. Keep it locked with us as security, and take a Business Loan against it."

Because the bank holds the FD as security, the risk is very low. So:

- **No underwriting, no field investigation (FI)** — both bypassed (confirmed closed in open points).
- **No insurance** — not needed for a secured loan.
- Loan size: **₹10 lakh to ₹1 crore**, tenure **3 to 12 months**, up to **90% of the FD value**, interest = **FD rate + 2%**.
- Who gets it: decided entirely by the **base file**. Base gives us the offer amount, ROI, tenure, FD account number, FD amount, CASA account number, promo/scheme IDs. Customer just logs in and sees the offer.

---

## 3. Why does anything need to change? (the two real problems)

The existing PQ journey trusts the base offer and disburses an *unsecured* loan. For FD-backed loans, that trust breaks in two places:

**Problem 1 — The base file is stale.**
Base was prepared last month. Between then and the day the customer logs in, the FD could have been closed, partially withdrawn, frozen, or lien-marked by some other loan. If we blindly trust base, we might give a "secured" loan whose security no longer exists.
→ **Fix: before showing the offer, call Finacle live and verify the FD is still clean.** If it isn't, soft-drop the customer.

**Problem 2 — Money must never leave before the FD is locked.**
Imagine we disburse first and plan to lien-mark later. In that gap, the customer could break the FD. Now the bank has given out a loan *and* returned the security. 
→ **Fix: lien marking must complete before disbursement — before Ops clearance in Ops cases, before FinnOne App-ID creation in STP cases.** Product's hard rule: **no disbursement before lien confirmation.**

Everything in this ticket is just these two safeguards, plus the FinnOne staging changes a secured product needs.

---

## 4. The journey, step by step (NEW = what we build in this ticket)

```
Customer logs in
   │
   ├─ Base offer check (does this customer have an FD-BL offer?)   — as-is
   ├─ Usual PQ checks: AUM, dedupe, Re-KYC, cooling period          — as-is
   │
Landing page: NOB, industry, vintage, purpose of loan, consents     — as-is
   │
   ▼  on "Proceed"
┌─────────────────────────────────────────────────────────────┐
│ NEW ①  FD STATUS CHECK (live Finacle call)                  │
│        FD okay?  → continue                                 │
│        FD bad?   → SOFT DROP (no hard rejection)            │
└─────────────────────────────────────────────────────────────┘
   │
Viki/Sangam → Blaze decision → Loan offer page (slider + FD shown) — as-is / UI ticket
   │
2FA → Loan review page (KFS, T&C — product to share changes)       — as-is / product
   │
BQS & Hunter checks                                                 — as-is
   │
   ├────────────── Ops case ──────────────┐      ┌──── STP case ────┐
   │                                      │      │                  │
   │  ┌────────────────────────────┐      │      │  ┌─────────────────────────┐
   │  │ NEW ②  LIEN MARKING        │      │      │  │ NEW ②  LIEN MARKING     │
   │  │ before Ops clearance       │      │      │  │ before App-ID creation  │
   │  └────────────────────────────┘      │      │  └─────────────────────────┘
   │        Ops clearance                 │      │                  │
   └──────────────────┬───────────────────┘      └────────┬─────────┘
                      ▼                                   ▼
        FinnOne App-ID creation → E-stamping → NEW ③ STAGING (secured-product fields)
                      │
                 Disbursement into customer's CASA account
```

Also: **on every resume**, the base offer *and* the FD status are re-checked (NEW) — because the FD can go bad between sessions too.

---

## 5. NEW ① — FD Status Check, in detail

**API:** `POST /finacle/term-deposit-details/enc/fetch-term-deposit-account-details` (encrypted ESB call). 
**Request:** just the `customerId`. **Response:** an array of *all* FDs the customer holds.

We find the FD whose account number matches the one base gave us, then check:

| Check | Expected | If it fails, it means… |
|---|---|---|
| `status` | `"Live"` | FD was closed/broken after base was prepared |
| `lienAmount` | `0` | Someone (another loan, tax authority…) already locked this FD |
| `autoRenewalFlg` | `"Y"` | FD will mature and pay out mid-loan — our security vanishes |
| `jointHolder` | sole holder | A joint FD can't be pledged by one person alone |
| `balance` | equals FD amount from base | Amount changed — the offer math (90% LTV) is no longer valid |

Any failure → **soft drop** (confirmed: soft reject, no base knock-off).

> ⚠️ **Mismatch to resolve:** the Jira ticket words the rules as "account must NOT be SIGNAT, must not be frozen" — but neither SIGNAT nor a freeze flag exists in the documented API response. And the sheet writes the expected `jointHolder` value as **1** in one place and **0** in another. The exact rule set must be confirmed with the BA before this logic is finalised.

---

## 6. NEW ② — Lien Marking, in detail

**API:** `/v2/JSON/C24Services` (ESB, lien marking). Success = response `Status: "000"`.

What we send:

| Field | Value | Where it comes from |
|---|---|---|
| `ValueDt` | today's date | system |
| `amountValue` | **full FD value** | FD fetch response |
| `AcctCurr` | `INR` | fixed |
| `BranchId` | FD's `solId` | FD fetch response |
| `AcctId` | FD account number | base |
| `BankId` | **??** | unconfirmed |
| `LienCode` / `Lien_Identifier` | tentatively **46323** | unconfirmed (Suneel/Nitu) |
| `Lien_Remarks` | the **BLA ID** | our application — this is how Ops can trace which loan locked which FD |

**Failure handling:** standard retries → still failing → **DLQ** (tech-support tray picks it up). The application waits; it must never slip past this step to disbursement.

> ⚠️ **Second mismatch:** AC3 of the ticket also asks us to call a *label* API (`/json/v2/fin_api/updateAccountLabel`), but the open-points tracker (item 10) says "LABEL CODE API — Not required, Closed". One of the two is wrong — confirm whether lien marking is one call or two.

---

## 7. NEW ③ — Staging changes

FinnOne must know this is a **secured, FD-backed** loan: new promo ID and scheme ID (both still pending from product), plus whatever secured-loan fields FinnOne staging expects. This part can only be specified once product shares promo/scheme and the policy OAS closes — we know *that* staging changes are needed, not yet the exact fields.

---

## 8. Which services change, and why

| Repo / service | What we add | Why there |
|---|---|---|
| **maximus-commons** | ESB clients + request/response models for the FD fetch API and the lien marking API; FD validation helper | All ESB integrations live in commons so other products can reuse them; BLO only consumes |
| **business-loan-orchestrator (BLO)** | The journey wiring: FD-check step + soft-drop decision maker, lien-marking step placed before Ops / before App-ID, resume-time FD re-check, retry→DLQ handling, staging payload updates | The BL journey DAG, decision makers and staging all live in BLO |
| **seed-data** | Config seed: lien code, BankId, promo ID, scheme ID, allowed FD scheme list, journey toggles | These values differ per environment and are unconfirmed — must be config, never hardcoded |
| **mountebank mocks** | Stub imposters for both new ESB endpoints | So local runs and e2e ApiTests work without real Finacle |
| *Not this ticket* | UI screens (offer page showing FD details), KFS/T&C template text, Blaze rule coding, base file creation | Owned by UI / product / policy (Blaze) / BIU respectively |

---

## 9. What's still pending, and what each item blocks

| # | Pending item | Who | What it blocks |
|---|---|---|---|
| 1 | Final **lien code / Lien_Identifier / BankId** (tentative 46323) | Suneel / Nitu | Can't test lien API end-to-end; we code it config-driven meanwhile |
| 2 | **Label API — required or not?** (AC3 vs tracker contradict) | BA / PO | Whether lien marking is one integration or two |
| 3 | **Final FD validation rules** (SIGNAT/frozen vs 5-field list; jointHolder 0 vs 1) | BA / PO | The validation logic itself |
| 4 | **Soft/hard drop scenario matrix** | PO | Decision-maker branches and drop screens |
| 5 | **Promo ID / Scheme ID** | Product (Neeraj) | Staging |
| 6 | **KFS / T&C / consent / pledge-letter changes** | Product (Nitika) | Review page content + staging docs |
| 7 | **Policy OAS + Blaze tags** | Policy (Manish) | What Viki/Sangam must send |
| 8 | Ticket is **Awaiting PO Signoff** | PO | ACs themselves may still change |

**What we can safely start now:** both API clients in commons (full request/response contracts are in the attachment), the DLQ/retry plumbing, and the journey skeleton — with every unconfirmed value (lien code, BankId, rules) kept configurable.

---

## 10. TL;DR

Customer has an FD → base offers a loan against it → we **live-check the FD is clean** (Live, zero lien, auto-renew, sole holder, amount matches) → journey runs like normal PQ → just before Ops/App-ID we **lock the FD** via the lien API (retry → DLQ if it fails) → stage to FinnOne as a **secured loan** → disburse. Two new ESB integrations in **commons**, journey wiring + staging in **BLO**, config in **seed-data**, stubs in **mountebank**.
