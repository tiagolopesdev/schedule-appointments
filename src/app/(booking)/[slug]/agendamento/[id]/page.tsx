import type { Metadata } from "next";

// Link privado do cliente (contém token): não indexar em buscadores.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export { default } from "@/modules/booking/screens/appointment/AppointmentScreen";
