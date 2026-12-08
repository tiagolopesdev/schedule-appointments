import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Box, Stack, Typography } from "@mui/material";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";
import { Content, SectionTitle } from "@/shared/components/ui";
import { C } from "@/shared/theme/colors";
import { MAX_SERVICES_PER_BOOKING } from "@/domain/booking/selection";
import { getPublicBusiness } from "@/modules/booking/data/business";
import ServicePicker from "@/modules/booking/components/ServicePicker";
import { InstallPrompt } from "@/shared/components/pwa";

// Tela inicial pública do negócio (app.com/[slug]): escolha de 1 a 3 serviços.
export default async function BookingHomeScreen({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPublicBusiness(slug);
  if (!data) notFound();
  const { business, services } = data;

  return (
    <>
      <Box sx={{ bgcolor: C.primary, color: C.onPrimary, px: 2.5, pt: 4, pb: 3 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <Box sx={{ width: 52, height: 52, borderRadius: "50%", bgcolor: C.surface, color: C.primary, display: "grid", placeItems: "center", fontWeight: 700, fontSize: 22 }}>
            {business.name.charAt(0).toUpperCase()}
          </Box>
          <Typography sx={{ fontSize: 20, fontWeight: 700 }}>{business.name}</Typography>
        </Stack>
        {business.address && (
          <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", pt: 1.25, opacity: 0.85 }}>
            <PlaceOutlined sx={{ fontSize: 16 }} />
            <Typography sx={{ fontSize: 13 }}>{business.address}</Typography>
          </Stack>
        )}
      </Box>
      <Box sx={{ pt: 2.5 }}>
        <Content>
          <SectionTitle action={<Typography variant="body2" color="text.secondary">até {MAX_SERVICES_PER_BOOKING} por horário</Typography>}>
            Escolha os serviços
          </SectionTitle>
          <Suspense>
            <ServicePicker slug={slug} services={services} />
          </Suspense>
          <InstallPrompt
            id={`booking-${business.slug}`}
            title={`Instale o app de ${business.name}`}
            description="Fica na tela inicial do celular: agende de novo em poucos toques."
          />
        </Content>
      </Box>
    </>
  );
}
