import { Chip } from "@mui/material";
import { C } from "@/shared/theme/colors";
import { STATUS_LABEL } from "@/domain/appointments/labels";

const STATUS_STYLE: Record<string, { bg: string; fg: string }> = {
  hold: { bg: C.fewBg, fg: C.fewFg },
  confirmed: { bg: C.soft, fg: C.primary },
  completed: { bg: C.availBg, fg: C.availFg },
  cancelled: { bg: C.fullBg, fg: C.fullFg },
  no_show: { bg: C.dangerBg, fg: C.dangerFg },
};

export function StatusChip({ status }: { status: string }) {
  const s = STATUS_STYLE[status] ?? STATUS_STYLE.confirmed;
  return <Chip size="small" label={STATUS_LABEL[status] ?? status} sx={{ bgcolor: s.bg, color: s.fg }} />;
}
