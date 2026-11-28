import assert from "node:assert/strict";
import { appointmentCanNotify } from "../src/healthtech_flow.ts";

const appointment = { patientId: "p-1", clinicianEmail: "care@northstar.health", startsAt: "2026-11-04T09:00:00Z", notificationChannel: "email" as const };
assert.equal(appointmentCanNotify(appointment, "northstar.health"), true);
assert.equal(appointmentCanNotify(appointment, "other.health"), false);
console.log("domain ownership decision: pass");
