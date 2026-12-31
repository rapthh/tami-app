import type { Metadata } from "next";
import { MenuRow } from "@/components/menu-row";
import { PageBody } from "@/components/page";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Goals" };

export default function Goals() {
  return (
    <PageBody>
      <Card>
        <div className="flex items-center gap-4">
          <MenuRow
            icon="account_balance_wallet"
            title="Bagian dari saldo"
            description="Goal itu bagian dari saldo kamu, bukan uang tambahan."
          />
        </div>
      </Card>
      <EmptyState
        icon="flag"
        title="Goals lagi disiapin"
        description="Nanti kamu bisa pasang target buat tabungan kamu."
        badge="Segera hadir"
      />
    </PageBody>
  );
}
