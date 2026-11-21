import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck, UserPlus, Users, Wallet } from "lucide-react";

import { notReadyYet } from "@/components/app/notify";
import { DatabaseNotice, EmptyState, PageHeader, Panel } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/_app/akun")({
  head: () => pageHead("Manajemen Akun", "Kelola akun admin, bendahara, dan akun warga per rumah RT 007."),
  component: AccountsPage,
});

function AccountsPage() {
  return (
    <div>
      <PageHeader
        title="Manajemen Akun"
        description="Satu akun utama untuk setiap rumah"
        actions={
          <Button variant="accent" onClick={() => notReadyYet("Buat akun")}>
            <UserPlus /> Buat akun
          </Button>
        }
      />
      <DatabaseNotice>Akun warga dibuat oleh admin dan dihubungkan ke satu rumah — warga tidak perlu mendaftar sendiri.</DatabaseNotice>

      <Tabs defaultValue="warga">
        <TabsList className="mb-4 grid h-11 w-full grid-cols-3 md:w-auto">
          <TabsTrigger value="warga">Warga</TabsTrigger>
          <TabsTrigger value="bendahara">Bendahara</TabsTrigger>
          <TabsTrigger value="admin">Admin</TabsTrigger>
        </TabsList>
        <TabsContent value="warga">
          <Panel><EmptyState icon={Users} title="Belum ada akun warga" description="Buat akun untuk 151 rumah sekaligus atau satu per satu." /></Panel>
        </TabsContent>
        <TabsContent value="bendahara">
          <Panel><EmptyState icon={Wallet} title="Belum ada akun bendahara" description="Bendahara mengelola pembayaran dan keuangan, tanpa akses pengaturan keamanan." /></Panel>
        </TabsContent>
        <TabsContent value="admin">
          <Panel><EmptyState icon={ShieldCheck} title="Belum ada akun admin" description="Ketua RT memiliki akses ke seluruh data dan fitur." /></Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
