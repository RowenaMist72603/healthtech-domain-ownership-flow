import { InfraiClient } from "./infrai_client.ts";
import { z } from "zod";

const domainRequest = z.object({ domain: z.string().min(1), email: z.string().email(), txtContent: z.string().min(1) });

export type Appointment = {
  patientId: string;
  clinicianEmail: string;
  startsAt: string;
  notificationChannel: "email";
};

export function appointmentCanNotify(appointment: Appointment, verifiedDomain: string): boolean {
  return appointment.notificationChannel === "email" && appointment.clinicianEmail.endsWith(`@${verifiedDomain}`);
}

export async function verifyClinicDomain(domain: string, email: string, txtContent: string): Promise<{ domain: string; zoneId: string; user: unknown }> {
  const input = domainRequest.parse({ domain, email, txtContent });
  const key = process.env.INFRAI_API_KEY;
  if (!key) throw new Error("INFRAI_API_KEY is required");
  const client = new InfraiClient(key);
  const added = await client.request<{ zone_id: string }>("/v1/dns/domain/add", "POST", { domain: input.domain });
  const zoneId = added.zone_id;
  await client.request("/v1/dns/record/upsert", "PUT", {
    zone_id: zoneId,
    record_type: "TXT",
    name: domain,
    content: input.txtContent,
    ttl: 300,
    metadata: { purpose: "clinic-domain-ownership" }
  });
  await client.request("/v1/dns/domain/verify", "POST", { domain: input.domain });
  const user = await client.request("/v1/auth/user/get_by_email", "GET", undefined, { email: input.email });
  return { domain: input.domain, zoneId, user };
}

if (process.argv[1]?.endsWith("healthtech_flow.ts")) {
  const domain = process.env.CLINIC_DOMAIN ?? "clinic.example";
  const email = process.env.CLINIC_EMAIL ?? `ops@${domain}`;
  const txtContent = process.env.CLINIC_TXT_CONTENT ?? "clinic-domain-ownership";
  const appointment: Appointment = { patientId: "patient-42", clinicianEmail: email, startsAt: "2026-11-04T09:00:00Z", notificationChannel: "email" };
  verifyClinicDomain(domain, email, txtContent).then((result) => {
    console.log(JSON.stringify({ ...result, notificationReady: appointmentCanNotify(appointment, result.domain) }, null, 2));
  });
}
