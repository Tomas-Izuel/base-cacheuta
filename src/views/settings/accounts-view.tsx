import { setAccountActive } from "@/controllers/settings.actions";
import type { Account } from "@/models/types";
import { SettingsNav } from "@/views/panel/settings-nav";
import { EmptyState } from "@/views/shared/empty-state";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";
import { AccountDialog } from "./account-dialog";
import { ActiveToggle } from "@/views/shared/active-toggle";
import { RowFact, RowFacts, SettingsList, SettingsRow } from "./settings-list";

export function AccountsView({ accounts }: { accounts: Account[] }) {
  return (
    <PageContainer>
      <SettingsNav />
      <PageHeader
        title="Cuentas"
        description="Las cuentas donde se reciben las transferencias. Al cargar un pago se elige a cuál entró."
        action={<AccountDialog />}
      />
      {accounts.length === 0 ? (
        <EmptyState>
          Todavía no cargaste cuentas. Agregá la primera para poder anotar a cuál entra cada transferencia.
        </EmptyState>
      ) : (
        <SettingsList>
          {accounts.map((account) => (
            <SettingsRow
              key={account.id}
              title={account.label}
              active={account.active}
              actions={
                <>
                  <AccountDialog account={account} />
                  <ActiveToggle
                    id={account.id}
                    active={account.active}
                    name={account.label}
                    action={setAccountActive}
                    deactivateTitle={`Desactivar ${account.label}`}
                    deactivateDescription="Deja de aparecer para cargar pagos nuevos. No se borra nada: los pagos que ya entraron ahí quedan guardados y la podés reactivar cuando quieras."
                  />
                </>
              }
            >
              <RowFacts>
                <RowFact label="Titular">{account.holderName}</RowFact>
                <RowFact label="Alias">{account.alias ?? "Sin alias"}</RowFact>
                <RowFact label="CBU o CVU">
                  <span className="break-all">{account.cbu ?? "Sin CBU"}</span>
                </RowFact>
              </RowFacts>
            </SettingsRow>
          ))}
        </SettingsList>
      )}
    </PageContainer>
  );
}
