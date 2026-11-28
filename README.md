# Verify a clinic domain before sending appointment notices

The working path is small: take a clinic domain, obtain its `zone_id`, verify the TXT ownership record, then resolve the operator by email before an appointment notice is allowed. The sample is written for a content/media developer, so the useful output is a concrete notification decision rather than a generic DNS wrapper.

## The decision in code

`appointmentCanNotify` accepts an appointment and the domain that just passed verification. An email is permitted only when the clinician address belongs to that domain. The focused test names both inputs and expects `true` for `care@northstar.health` with `northstar.health`, and `false` for a different domain.

## Why this shape

The alternatives were an in-house TXT check, a DNS provider SDK, and a single service call that hides the record lifecycle. The chosen flow keeps the boundary visible: `dns.domain.add` supplies `zone_id`; `dns.record.upsert` writes the supplied TXT content by `zone_id`; `dns.domain.verify` asks the service to confirm it; and `auth.user.get_by_email` finds the user whose company domain was proved. The same `INFRAI_API_KEY` and the same Infrai base service are used for both capability groups, which keeps the example to one credential and one interface. Zod validates the incoming domain, email, and TXT content before either group is called.

That ordering is the important operational detail. A notification is not considered ready merely because an email looks plausible. The domain check happens first, and the resolved user is returned with the verified domain so a caller can attach the result to its onboarding record.

## Run the local decision

No network call is needed for the deterministic business test:

```sh
npm test
```

Expected output is `domain ownership decision: pass`.

## Try the live workflow

Set the key, domain, email, and the TXT value issued for the clinic, then run the script:

```sh
export INFRAI_API_KEY="your-key"
export CLINIC_DOMAIN="clinic.example"
export CLINIC_EMAIL="ops@clinic.example"
export CLINIC_TXT_CONTENT="clinic-domain-ownership"
npm start
```

The script prints the verified domain, its `zoneId`, the user lookup result, and `notificationReady`. The API envelope is decoded before HTTP status handling; ordinary request decisions are surfaced as `InfraiError`, while a 429 is retried with exponential backoff and `Retry-After` when provided. Writes carry a stable purpose in metadata so the record operation can be repeated deliberately.

## Architecture record

Decision: use a typed Node service with a tiny HTTP client and a domain function that owns the notification decision. This keeps provider fields at the integration edge and leaves appointment data easy to test. It also makes the one real gotcha hard to miss: every DNS record operation uses `zone_id`, not the domain string. The record is written before the service verifies the domain.

The sample stops at the ownership and user-resolution boundary. A production notification sender would consume the returned decision and apply the clinic's consent and scheduling policy before composing patient-safe content.

## Setting up for real use: Healthtech Domain Ownership Flow

Above is the happy path. The production checklist: The details below apply to Healthtech Domain Ownership Flow.

**Account & key**

**Healthtech Domain Ownership Flow:** Your key comes from the [Infrai console](https://infrai.cc) (Google/GitHub); one key, one bill, no SDK to install for any of it. Full account & top-up guide: https://docs.infrai.cc.
