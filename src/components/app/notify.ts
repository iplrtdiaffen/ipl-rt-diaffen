import { toast } from "sonner";

export function notReadyYet(feature: string) {
  toast.info(`${feature} aktif setelah database terhubung`, {
    description: "Fitur ini sedang disiapkan di tahap berikutnya.",
  });
}
