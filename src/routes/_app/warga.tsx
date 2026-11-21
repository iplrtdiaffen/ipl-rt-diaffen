import { createFileRoute } from "@tanstack/react-router";
import { History, UserRound, Users } from "lucide-react";

import { DatabaseNotice, EmptyState, PageHeader, Panel } from "@/components/app/ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/warga")({
  head: () => pageHead("Data Warga", "Data pemilik, penghuni, dan riwayat pergantian pemilik rumah RT 007."),
  component: ResidentsPage,
});

function ResidentsPage() {
  return (
    <div>
      <PageHeader title="Data Warga" description="Pemilik, penghuni, dan riwayat pergantiannya" />
      <DatabaseNotice />

      <Tabs defaultValue="pemilik">
        <TabsList className="mb-4 grid h-11 w-full grid-cols-3 md:w-auto">
          <TabsTrigger value="pemilik">Pemilik</TabsTrigger>
          <TabsTrigger value="penghuni">Penghuni</TabsTrigger>
          <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        </TabsList>
        <TabsContent value="pemilik">
          <Panel>
            <EmptyState icon={UserRound} title="Data pemilik belum dimuat" description="151 pemilik aktif dengan nomor WhatsApp masing-masing." />
          </Panel>
        </TabsContent>
        <TabsContent value="penghuni">
          <Panel>
            <EmptyState icon={Users} title="Data penghuni belum dimuat" description="Penghuni bisa berbeda dari pemilik, misalnya rumah yang disewakan." />
          </Panel>
        </TabsContent>
        <TabsContent value="riwayat">
          <Panel>
            <EmptyState
              icon={History}
              title="Belum ada riwayat pergantian"
              description="Pemilik lama tetap tersimpan, tanggal pergantian dicatat, dan tunggakan tetap melekat pada rumah."
            />
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
